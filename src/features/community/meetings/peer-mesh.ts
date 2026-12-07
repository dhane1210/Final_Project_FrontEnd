export type Peer = { id: string; username: string }
export type RemotePeer = Peer & { stream: MediaStream | null; state: RTCPeerConnectionState }
type Signal = { type: 'offer' | 'answer'; sdp: string }
type PeerEntry = { connection: RTCPeerConnection; controller: AbortController; tile: RemotePeer }

function gathered(connection: RTCPeerConnection, signal: AbortSignal) {
  if (signal.aborted) return Promise.reject(signal.reason)
  if (connection.iceGatheringState === 'complete') return Promise.resolve()

  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => finish(new Error('ICE gathering timed out')), 12000)
    function finish(error?: unknown) {
      window.clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      connection.removeEventListener('icegatheringstatechange', check)
      if (error) reject(error)
      else resolve()
    }
    function abort() { finish(signal.reason) }
    function check() { if (connection.iceGatheringState === 'complete') finish() }
    signal.addEventListener('abort', abort, { once: true })
    connection.addEventListener('icegatheringstatechange', check)
    check()
  })
}

export function createPeerMesh(
  local: MediaStream | null,
  publish: (peers: RemotePeer[]) => void,
  relay: (id: string, signal: Signal) => Promise<void>,
) {
  const entries = new Map<string, PeerEntry>()
  const update = () => publish([...entries.values()].map(({ tile }) => ({ ...tile })))

  function remove(id: string) {
    const peer = entries.get(id)
    if (!peer) return
    entries.delete(id)
    peer.controller.abort()
    peer.connection.ontrack = null
    peer.connection.onconnectionstatechange = null
    peer.connection.close()
    for (const track of peer.tile.stream?.getTracks() ?? []) track.stop()
    update()
  }

  function create(remote: Peer) {
    if (entries.has(remote.id) || entries.size >= 3) return
    const connection = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
    const peer = { connection, controller: new AbortController(),
      tile: { ...remote, stream: null, state: 'new' } as RemotePeer }
    entries.set(remote.id, peer)
    connection.ontrack = ({ track }) => {
      if (!peer.tile.stream) peer.tile.stream = new MediaStream()
      if (!peer.tile.stream.getTracks().includes(track)) peer.tile.stream.addTrack(track)
      update()
    }
    connection.onconnectionstatechange = () => {
      peer.tile.state = connection.connectionState
      update()
    }
    update()
    return peer
  }

  async function sendLocal(peer: PeerEntry, type: Signal['type']) {
    await gathered(peer.connection, peer.controller.signal)
    const description = peer.connection.localDescription
    if (description?.type !== type || !description.sdp) throw new Error('Local description unavailable')
    if (!peer.controller.signal.aborted) await relay(peer.tile.id, { type, sdp: description.sdp })
  }

  function fail(peer: PeerEntry) {
    if (peer.controller.signal.aborted) return
    peer.tile.state = 'failed'
    const connection = peer.connection
    connection.ontrack = null
    connection.onconnectionstatechange = null
    connection.close()
    for (const track of peer.tile.stream?.getTracks() ?? []) track.stop()
    peer.tile.stream = null
    update()
  }

  const kinds = ['audio', 'video'] as const

  return {
    remove,
    close: () => {
      for (const id of entries.keys()) remove(id)
    },
    async offer(remote: Peer) {
      const peer = create(remote)
      if (!peer) return
      try {
        for (const kind of kinds) {
          const track = local?.getTracks().find(track => track.kind === kind && track.readyState === 'live')
          peer.connection.addTransceiver(track ?? kind, track && local
            ? { direction: 'sendrecv', streams: [local] }
            : { direction: 'recvonly' })
        }
        await peer.connection.setLocalDescription(await peer.connection.createOffer())
        await sendLocal(peer, 'offer')
      } catch {
        fail(peer)
      }
    },
    async answer(remote: Peer, signal: RTCSessionDescriptionInit) {
      const peer = create(remote)
      if (!peer) return
      try {
        await peer.connection.setRemoteDescription(signal)
        for (const transceiver of peer.connection.getTransceivers()) {
          const track = local?.getTracks().find(track => track.kind === transceiver.receiver.track.kind && track.readyState === 'live')
          if (track && local) {
            transceiver.direction = 'sendrecv'
            transceiver.sender.setStreams(local)
            await transceiver.sender.replaceTrack(track)
          } else {
            transceiver.direction = 'recvonly'
          }
        }
        await peer.connection.setLocalDescription(await peer.connection.createAnswer())
        await sendLocal(peer, 'answer')
      } catch {
        fail(peer)
      }
    },
    async receiveAnswer(id: string, signal: RTCSessionDescriptionInit) {
      const peer = entries.get(id)
      if (!peer || peer.connection.signalingState !== 'have-local-offer') return
      try {
        await peer.connection.setRemoteDescription(signal)
      } catch {
        fail(peer)
      }
    },
  }
}
