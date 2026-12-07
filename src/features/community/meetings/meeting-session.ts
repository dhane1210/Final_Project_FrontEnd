import axios from 'axios'
import { z } from 'zod'
import { authenticatedSocket } from '@/shared/realtime/socket'
import { apiClient } from '@/shared/api/client'
import { hasAttendance, leaveAttendance, registerAttendance, uuid, type Meeting } from './meeting-api'
import { createPeerMesh, type Peer, type RemotePeer } from './peer-mesh'

export type CallStatus = 'connecting' | 'joining' | 'joined' | 'reconnecting' | 'leaving' | 'left' | 'evicted' | 'error'
export type CallState = { status: CallStatus; message?: string }

const peer = z.object({ id: uuid, username: z.string() })
const offer = z.object({
  callerID: uuid, username: z.string(),
  signal: z.object({ type: z.literal('offer'), sdp: z.string().min(1) }),
})
const answer = z.object({
  id: uuid, signal: z.object({ type: z.literal('answer'), sdp: z.string().min(1) }),
})
const failure = z.object({ success: z.literal(false), code: z.string() })
const joined = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), roomID: uuid, peerID: uuid }), failure,
])
const relayed = z.discriminatedUnion('success', [z.object({ success: z.literal(true) }), failure])
const signalingUrl = import.meta.env.VITE_SIGNALING_SERVER?.trim() || 'http://127.0.0.1:8000'

const admissionErrors: Record<string, string> = {
  FORBIDDEN: 'Spring could not authorize you for this meeting. Check your community access.',
  ROOM_FULL: 'This meeting already has four participants. Try again after someone leaves.',
  ALREADY_JOINED: 'Your account has already joined this meeting in another session.',
}

export function startMeetingSession({
  meeting, accountId, token, local, stateChanged, peersChanged, stopMedia, attendanceChanged,
}: {
  meeting: Meeting; accountId: number; token: string; local: MediaStream | null
  stateChanged: (state: CallState) => void; peersChanged: (peers: RemotePeer[]) => void
  stopMedia: () => void; attendanceChanged: () => void
}) {
  const socket = authenticatedSocket(signalingUrl, token, 4, import.meta.env.VITE_SIGNALING_PATH?.trim() || undefined)
  const preparation = new AbortController()
  let attendance: Promise<void> | undefined
  let activated = false
  let admitted = false
  let closed = false
  let generation = 0
  let roster: Peer[] = []
  let earlyOffers: z.infer<typeof offer>[] = []
  let mesh: ReturnType<typeof createPeerMesh> | undefined

  function resetPeers() {
    generation++
    const previousMesh = mesh
    mesh = undefined
    previousMesh?.close()
    roster = []
    earlyOffers = []
  }

  async function finish(state: CallState | null, keepExisting = false) {
    if (closed) return
    closed = true
    preparation.abort()
    resetPeers()
    socket.removeAllListeners()
    socket.io.off('reconnect_failed', reconnectFailed)
    socket.disconnect()
    if (state) {
      peersChanged([])
      stopMedia()
      stateChanged({ status: 'leaving', message: state.message })
    }
    await attendance?.catch(() => undefined)
    let cleanupFailed = false
    if (!keepExisting && (activated || admitted)) {
      try {
        await leaveAttendance(meeting.id, token)
      } catch {
        cleanupFailed = true
      }
    }
    attendanceChanged()
    if (state) stateChanged(cleanupFailed
      ? { ...state, message: [state.message, 'Attendance cleanup could not be confirmed.'].filter(Boolean).join(' ') }
      : state)
  }

  async function prepareAttendance() {
    if (await hasAttendance(meeting.id, accountId, token, preparation.signal) || closed) return
    try {
      await registerAttendance(meeting.id)
      activated = true
    } catch (error) {
      if (!axios.isAxiosError(error) || (error.response && error.response.status < 500)) throw error
      // A timed-out write can have reached Spring. Check before allowing another write.
      if (await hasAttendance(meeting.id, accountId, token)) {
        activated = true
      } else {
        throw new Error('Attendance status could not be confirmed.')
      }
    }
    if (!closed) attendanceChanged()
  }

  async function connect() {
    const attempt = ++generation
    stateChanged({ status: 'joining' })
    try {
      attendance ??= prepareAttendance()
      await attendance
      if (closed || attempt !== generation || !socket.connected) return
    } catch {
      if (!closed) void finish({ status: 'error', message: 'Could not confirm your attendance with Spring.' })
      return
    }
    try {
      const result = joined.parse(await socket.timeout(25000).emitWithAck('join room', { roomID: meeting.meetingId }))
      if (closed || attempt !== generation) return
      if (!result.success) {
        const message = admissionErrors[result.code] ?? 'The signaling service could not open this room. Try again.'
        void finish({ status: result.code === 'FORBIDDEN' && admitted ? 'evicted' : 'error', message },
          result.code === 'ALREADY_JOINED')
        return
      }
      if (result.roomID !== meeting.meetingId) throw new Error('Unexpected room')
      admitted = true
      mesh = createPeerMesh(local, peers => {
        if (!closed && attempt === generation) peersChanged(peers)
      }, async (id, signal) => {
        if (closed || attempt !== generation || !socket.connected) throw new Error('Disconnected')
        const reply = signal.type === 'offer'
          ? await socket.timeout(12000).emitWithAck('sending signal', { userToSignal: id, signal })
          : await socket.timeout(12000).emitWithAck('returning signal', { callerID: id, signal })
        if (!relayed.parse(reply).success) throw new Error('Signal rejected')
      })
      stateChanged({ status: 'joined' })
      for (const target of roster) void mesh.offer(target)
      for (const incoming of earlyOffers) {
        void mesh.answer({ id: incoming.callerID, username: incoming.username }, incoming.signal)
      }
      roster = []
      earlyOffers = []
    } catch {
      if (!closed && attempt === generation) void finish({ status: 'error', message: 'The room did not confirm your connection.' })
    }
  }

  function reconnectFailed() {
    void finish({ status: 'error', message: 'The meeting connection could not be restored.' })
  }

  socket.on('all users', payload => {
    const result = z.array(peer).max(3).safeParse(payload)
    if (!mesh && result.success) roster = result.data
  })
  socket.on('user joined', payload => {
    const result = offer.safeParse(payload)
    if (!result.success) return
    const incoming = result.data
    if (mesh) void mesh.answer({ id: incoming.callerID, username: incoming.username }, incoming.signal)
    else if (earlyOffers.length < 3) earlyOffers.push(incoming)
  })
  socket.on('receiving returned signal', payload => {
    const result = answer.safeParse(payload)
    if (result.success) void mesh?.receiveAnswer(result.data.id, result.data.signal)
  })
  socket.on('user left', id => {
    mesh?.remove(id)
    roster = roster.filter(person => person.id !== id)
    earlyOffers = earlyOffers.filter(incoming => incoming.callerID !== id)
  })
  socket.on('disconnect', reason => {
    if (reason === 'io server disconnect') {
      void finish({ status: 'evicted', message: 'Your authorization for this meeting ended.' })
    } else {
      resetPeers()
      peersChanged([])
      stateChanged({ status: 'reconnecting' })
    }
  })
  socket.on('connect_error', (error: Error & { data?: { code?: string } }) => {
    if (error.data?.code === 'UNAUTHORIZED') {
      void finish({ status: 'evicted', message: 'Your meeting session could not be verified.' })
      void apiClient.get('/users/me').catch(() => undefined)
    } else if (!socket.active) {
      void finish({ status: 'error', message: 'The signaling service is unavailable. Try again shortly.' })
    } else {
      stateChanged({ status: 'reconnecting' })
    }
  })
  socket.io.on('reconnect_failed', reconnectFailed)
  socket.on('connect', connect)
  stateChanged({ status: 'connecting' })
  socket.connect()

  return { leave: () => finish({ status: 'left' }), dispose: () => void finish(null) }
}
