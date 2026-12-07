import { useEffect, useRef, useState } from 'react'

type Device = 'video' | 'audio'

export function useMeetingMedia(token: string) {
  const stream = useRef<MediaStream | null>(null)
  const generation = useRef({ value: 0 }).current
  const pending = useRef(new Set<Device>())
  const [devices, setDevices] = useState<Record<Device, boolean>>({ video: false, audio: false })
  const [requests, setRequests] = useState<Device[]>([])
  const [error, setError] = useState('')

  function stop() {
    generation.value++
    pending.current.clear()
    stream.current?.getTracks().forEach(track => track.stop())
    stream.current = null
    setRequests([])
    setDevices({ video: false, audio: false })
  }

  useEffect(() => {
    const active = pending.current
    return () => {
      generation.value++
      active.clear()
      stream.current?.getTracks().forEach(track => track.stop())
      stream.current = null
    }
  }, [generation, token])

  async function toggle(kind: Device, allowCapture: boolean) {
    const track = stream.current?.getTracks().find(track => track.kind === kind && track.readyState === 'live')
    if (track) {
      track.enabled = !track.enabled
      setDevices(previous => ({ ...previous, [kind]: track.enabled }))
      return
    }
    if (!allowCapture || pending.current.has(kind)) return
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Media devices are available only in a supported browser on localhost or HTTPS. You can still join without them.')
      return
    }

    const attempt = generation.value
    const label = kind === 'video' ? 'Camera' : 'Microphone'
    pending.current.add(kind)
    setRequests([...pending.current])
    setError('')
    try {
      const captured = await navigator.mediaDevices.getUserMedia(kind === 'video' ? { video: true } : { audio: true })
      if (attempt !== generation.value) {
        captured.getTracks().forEach(track => track.stop())
        return
      }
      const selected = captured.getTracks().find(track => track.kind === kind)
      for (const other of captured.getTracks()) if (other !== selected) other.stop()
      if (!selected) throw new Error('Device track unavailable')
      stream.current ??= new MediaStream()
      stream.current.addTrack(selected)
      setDevices(previous => ({ ...previous, [kind]: true }))
    } catch (error) {
      if (attempt === generation.value) {
        const denied = error instanceof DOMException && error.name === 'NotAllowedError'
        setError(`${label} ${denied ? 'permission was denied' : 'is unavailable'}. You can join without it.`)
      }
    } finally {
      if (attempt === generation.value) {
        pending.current.delete(kind)
        setRequests([...pending.current])
      }
    }
  }

  return { stream, devices, requests, error, toggle, stop }
}
