import { useQueryClient } from '@tanstack/react-query'
import { LogOut, Mic, MicOff, Video, VideoOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { buttonVariants } from '@/shared/ui/button-variants'
import { communityMeetings } from '@/features/patient/patient-api'
import { meetingList, type Meeting } from './meeting-api'
import { startMeetingSession, type CallState } from './meeting-session'
import type { RemotePeer } from './peer-mesh'
import { useMeetingMedia } from './useMeetingMedia'

const labels: Record<CallState['status'], string> = {
  connecting: 'Connecting to signaling…',
  joining: 'Confirming attendance and room access…',
  joined: 'In the meeting',
  reconnecting: 'Connection interrupted. Reconnecting…',
  leaving: 'Leaving the meeting…',
  left: 'You left the meeting.',
  evicted: 'Meeting access ended.',
  error: 'Could not join the meeting.',
}

function MediaTile({ stream, label, local = false, status, hasVideo }: {
  stream: MediaStream | null; label: string; local?: boolean; status?: string; hasVideo?: boolean
}) {
  const element = useRef<HTMLVideoElement>(null)
  const [blocked, setBlocked] = useState(false)
  useEffect(() => {
    const video = element.current
    if (!video) return
    video.srcObject = stream
    let attached = true
    if (stream) void video.play().then(() => { if (attached) setBlocked(false) })
      .catch(() => { if (attached) setBlocked(true) })
    return () => {
      attached = false
      video.srcObject = null
    }
  }, [stream])
  return <figure className="relative overflow-hidden rounded-xl bg-muted">
    <div className="relative grid aspect-video place-items-center">
      <video ref={element} autoPlay playsInline muted={local} aria-label={`${label} media`}
        className={hasVideo ? 'absolute inset-0 h-full w-full object-cover' : 'sr-only'} />
      {!hasVideo && <VideoOff aria-hidden="true" className="size-7 text-muted-foreground" />}
      {stream && blocked && <button type="button" className={buttonVariants({ variant: 'secondary', className: 'absolute bottom-2 right-2' })}
        onClick={() => void element.current?.play().then(() => setBlocked(false)).catch(() => undefined)}>Play {label.toLowerCase()} media</button>}
    </div>
    <figcaption className="flex flex-wrap items-center justify-between gap-1 px-3 py-2 text-sm">
      <span className="font-semibold wrap-anywhere">{label}</span>
      {status && <span className="text-xs text-muted-foreground">{status}</span>}
    </figcaption>
  </figure>
}

export function MeetingRoom({ meeting, accountId, token }: { meeting: Meeting; accountId: number; token: string }) {
  const client = useQueryClient()
  const media = useMeetingMedia(token)
  const [call, setCall] = useState<CallState | null>(null)
  const [peers, setPeers] = useState<RemotePeer[]>([])
  const session = useRef<ReturnType<typeof startMeetingSession> | null>(null)
  const mount = useRef(0)
  const active = call && ['connecting', 'joining', 'joined', 'reconnecting', 'leaving'].includes(call.status)
  const supported = typeof RTCPeerConnection !== 'undefined' && typeof MediaStream !== 'undefined'

  useEffect(() => () => {
    mount.current++
    session.current?.dispose()
    session.current = null
  }, [token])

  function join() {
    if (session.current || !supported || media.requests.length || call?.status === 'evicted') return
    const generation = mount.current
    session.current = startMeetingSession({
      meeting, accountId, token, local: media.stream.current,
      stateChanged: state => {
        if (mount.current !== generation) return
        if (state.status === 'left' || state.status === 'error' || state.status === 'evicted') session.current = null
        setCall(state)
      },
      peersChanged: next => { if (mount.current === generation) setPeers(next) },
      stopMedia: media.stop,
      attendanceChanged: () => {
        if (mount.current !== generation) return
        void client.invalidateQueries({ queryKey: meetingList(accountId, meeting.communityId).queryKey })
        void client.invalidateQueries({ queryKey: communityMeetings(accountId, meeting.communityId).queryKey })
      },
    })
  }

  const CameraIcon = media.devices.video ? Video : VideoOff
  const MicrophoneIcon = media.devices.audio ? Mic : MicOff
  const capture = (kind: 'video' | 'audio') => !!media.stream.current?.getTracks().some(track => track.kind === kind && track.readyState === 'live')
  const togglesDisabled = call?.status === 'leaving' || call?.status === 'evicted'
  return <section aria-labelledby="room-heading" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
    <div className="space-y-1">
      <h3 id="room-heading" className="text-lg font-bold">{active ? 'Meeting room' : 'Before you join'}</h3>
      {!active && call?.status !== 'evicted' && <p className="text-sm text-muted-foreground">Preview your camera or microphone, or join to listen and watch.</p>}
      {call && <p role="status" className="text-sm font-semibold">{labels[call.status]}</p>}
      {call?.message && <p role="alert" className="text-sm text-destructive">{call.message}</p>}
      {!supported && <p role="alert" className="text-sm text-destructive">This browser does not support WebRTC meetings.</p>}
      {media.error && <p role="status" className="text-sm text-muted-foreground">{media.error}</p>}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <MediaTile stream={media.stream.current} label="You" local hasVideo={media.devices.video}
        status={media.devices.audio ? 'Microphone on' : 'Microphone off'} />
      {peers.map(peer => <MediaTile key={peer.id} label={peer.username} stream={peer.stream}
        hasVideo={!!peer.stream?.getVideoTracks().length}
        status={peer.state === 'failed' ? 'Media connection failed' : peer.state === 'connected' ? 'Connected' : 'Connecting media…'} />)}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={buttonVariants({ variant: 'secondary' })} aria-pressed={media.devices.video}
        disabled={togglesDisabled || media.requests.includes('video') || (!!active && !capture('video'))}
        onClick={() => void media.toggle('video', !active)}><CameraIcon aria-hidden="true" /> Camera</button>
      <button type="button" className={buttonVariants({ variant: 'secondary' })} aria-pressed={media.devices.audio}
        disabled={togglesDisabled || media.requests.includes('audio') || (!!active && !capture('audio'))}
        onClick={() => void media.toggle('audio', !active)}><MicrophoneIcon aria-hidden="true" /> Microphone</button>
      {active ? <button type="button" className={buttonVariants()} disabled={call.status === 'leaving'}
        onClick={() => void session.current?.leave()}><LogOut aria-hidden="true" /> Leave meeting</button>
        : call?.status !== 'evicted' && <button type="button" className={buttonVariants()}
          disabled={!supported || media.requests.length > 0} onClick={join}><Video aria-hidden="true" /> Join meeting</button>}
    </div>
  </section>
}
