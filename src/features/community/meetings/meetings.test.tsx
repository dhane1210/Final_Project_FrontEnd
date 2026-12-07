// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { InternalAxiosRequestConfig } from 'axios'
import { apiClient } from '@/shared/api/client'
import { authenticatedSocket } from '@/shared/realtime/socket'
import { startMeetingSession, type CallState } from './meeting-session'
import { useMeetingMedia } from './useMeetingMedia'

vi.mock('@/shared/realtime/socket', () => ({ authenticatedSocket: vi.fn() }))

const savedAdapter = apiClient.defaults.adapter
const mediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
const room = '01234567-89ab-4def-8123-456789abcdef'
const self = '01234567-89ab-4def-8123-456789abcdee'
const other = '01234567-89ab-4def-8123-456789abcded'
const meeting = { id: 9, meetingId: room, communityId: 15, hostId: 1, hostName: 'Synthetic host',
  isActive: true, title: 'Synthetic meeting', description: 'Example', startTime: '2026-06-01T10:00:00Z', endTime: '2026-06-01T11:00:00Z' }

class TestSocket {
  connected = false
  active = true
  handlers = new Map<string, (...args: unknown[]) => unknown>()
  reply: unknown = { success: true, roomID: room, peerID: self }
  roster: unknown[] = []
  io = { on: vi.fn(), off: vi.fn() }
  on(event: string, callback: (...args: unknown[]) => unknown) { this.handlers.set(event, callback); return this }
  removeAllListeners = vi.fn(() => this.handlers.clear())
  connect = vi.fn()
  disconnect = vi.fn()
  timeout = () => this
  emitWithAck = vi.fn(async (event: string) => {
    if (event === 'join room') {
      this.handlers.get('all users')?.(this.roster)
      return this.reply
    }
    return { success: true }
  })
  async trigger(event: string, ...args: unknown[]) {
    if (event === 'connect') this.connected = true
    if (event === 'disconnect') this.connected = false
    await this.handlers.get(event)?.(...args)
  }
}

class TestPeer {
  static created: TestPeer[] = []
  iceGatheringState = 'complete'
  localDescription = { type: 'offer', sdp: 'synthetic SDP' }
  connectionState = 'new'
  signalingState = 'have-local-offer'
  addTransceiver = vi.fn()
  createOffer = vi.fn(async () => this.localDescription)
  setLocalDescription = vi.fn()
  close = vi.fn()
  constructor() { TestPeer.created.push(this) }
}

const start = (alreadyAttending = false) => {
  const socket = new TestSocket()
  vi.mocked(authenticatedSocket).mockReturnValue(socket as unknown as ReturnType<typeof authenticatedSocket>)
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, headers: {}, status: 200, statusText: 'OK', data: config.url?.endsWith('/attendees') && alreadyAttending ? [{ id: 2 }] : [],
  }))
  apiClient.defaults.adapter = adapter
  const publish = vi.fn<(state: CallState) => void>()
  const stopMedia = vi.fn()
  const peersChanged = vi.fn()
  const session = startMeetingSession({ meeting, accountId: 2, token: 'synthetic-token', local: null,
    stateChanged: publish, peersChanged, stopMedia, attendanceChanged: vi.fn() })
  return { socket, adapter, publish, stopMedia, session }
}

function posts(adapter: ReturnType<typeof start>['adapter']) {
  return adapter.mock.calls.filter(([config]) => config.method === 'post').map(([config]) => config.url)
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  TestPeer.created = []
  apiClient.defaults.adapter = savedAdapter
  if (mediaDevices) Object.defineProperty(navigator, 'mediaDevices', mediaDevices)
  else Reflect.deleteProperty(navigator, 'mediaDevices')
  vi.resetAllMocks()
})

it('rolls back fresh numeric attendance after a full UUID room rejects the join', async () => {
  const { socket, adapter, publish, stopMedia } = start()
  socket.reply = { success: false, code: 'ROOM_FULL' }
  expect(adapter).not.toHaveBeenCalled()
  expect(authenticatedSocket).toHaveBeenCalledWith('http://127.0.0.1:8000', 'synthetic-token', 4, undefined)
  await socket.trigger('connect')
  await waitFor(() => expect(publish).toHaveBeenLastCalledWith({ status: 'error', message: expect.stringContaining('four participants') }))
  expect(socket.emitWithAck).toHaveBeenCalledWith('join room', { roomID: room })
  expect(posts(adapter)).toEqual(['/meetings/9/join', '/meetings/9/leave'])
  expect(stopMedia).toHaveBeenCalledTimes(1)
  expect(socket.handlers.size).toBe(0)
})

it.each([
  { code: 'ALREADY_JOINED', existing: true, expected: [] },
  { code: 'ALREADY_JOINED', existing: false, expected: ['/meetings/9/join'] },
  { code: 'FORBIDDEN', existing: true, expected: [] },
])('protects other attendance during $code admission (pre-existing: $existing)', async ({ code, existing, expected }) => {
  const { socket, adapter, publish } = start(existing)
  socket.reply = { success: false, code }
  await socket.trigger('connect')
  await waitFor(() => expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'error' })))
  expect(posts(adapter)).toEqual(expected)
})

it('rolls back attendance when a join acknowledgement times out', async () => {
  const { socket, adapter, publish } = start()
  socket.emitWithAck.mockRejectedValueOnce(new Error('Synthetic timeout'))
  await socket.trigger('connect')
  await waitFor(() => expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'error' })))
  expect(posts(adapter)).toEqual(['/meetings/9/join', '/meetings/9/leave'])
})

it('cleans up a registration that finishes after navigation with the departing session', async () => {
  const { socket, adapter, session } = start()
  let complete!: () => void
  const registration = new Promise<void>(resolve => { complete = resolve })
  adapter.mockImplementation(async config => {
    if (config.url === '/meetings/9/join') await registration
    return { config, headers: {}, status: 200, statusText: 'OK', data: [] }
  })
  const connecting = socket.trigger('connect')
  await waitFor(() => expect(posts(adapter)).toEqual(['/meetings/9/join']))
  session.dispose()
  complete()
  await connecting
  await waitFor(() => expect(posts(adapter)).toEqual(['/meetings/9/join', '/meetings/9/leave']))
  const cleanup = adapter.mock.calls.at(-1)?.[0]
  expect(cleanup?.preserveAuthorization).toBe(true)
  expect(cleanup?.headers.get('Authorization')).toBe('Bearer synthetic-token')
  expect(socket.emitWithAck).not.toHaveBeenCalled()
})

it('offers receive-only media, closes peers on departure or disconnect, and never retries after eviction', async () => {
  vi.stubGlobal('RTCPeerConnection', TestPeer)
  const { socket, publish, stopMedia, adapter } = start()
  socket.roster = [{ id: other, username: 'Synthetic peer' }]
  await socket.trigger('connect')
  await waitFor(() => expect(socket.emitWithAck).toHaveBeenCalledWith('sending signal', {
    userToSignal: other, signal: { type: 'offer', sdp: 'synthetic SDP' },
  }))
  expect(TestPeer.created[0].addTransceiver.mock.calls).toEqual([
    ['audio', { direction: 'recvonly' }], ['video', { direction: 'recvonly' }],
  ])
  await socket.trigger('user left', other)
  expect(TestPeer.created[0].close).toHaveBeenCalledOnce()
  await socket.trigger('disconnect', 'transport close')
  expect(stopMedia).not.toHaveBeenCalled()
  expect(publish).toHaveBeenLastCalledWith({ status: 'reconnecting' })
  await socket.trigger('connect')
  expect(TestPeer.created).toHaveLength(2)
  await socket.trigger('disconnect', 'io server disconnect')
  await waitFor(() => expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'evicted' })))
  expect(TestPeer.created[1].close).toHaveBeenCalledOnce()
  expect(stopMedia).toHaveBeenCalledOnce()
  expect(socket.connect).toHaveBeenCalledOnce()
  expect(socket.handlers.size).toBe(0)
  expect(posts(adapter)).toEqual(['/meetings/9/join', '/meetings/9/leave'])
})

it('reports denied permissions while allowing a later audio-only capture', async () => {
  const audio = { kind: 'audio', enabled: true, readyState: 'live', stop: vi.fn() }
  vi.stubGlobal('MediaStream', class {
    addTrack = vi.fn()
    getTracks = () => [audio]
  })
  const getUserMedia = vi.fn().mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
    .mockResolvedValueOnce({ getTracks: () => [audio] })
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
  const { result, unmount } = renderHook(() => useMeetingMedia('synthetic-token'))
  await act(async () => result.current.toggle('video', true))
  expect(result.current.error).toContain('Camera permission was denied')
  await act(async () => result.current.toggle('audio', true))
  expect(result.current.devices).toEqual({ audio: true, video: false })
  expect(getUserMedia.mock.calls).toEqual([[{ video: true }], [{ audio: true }]])
  unmount()
  expect(audio.stop).toHaveBeenCalledOnce()
})

it('stops tracks from a permission prompt resolved after unmount', async () => {
  let grant!: (stream: unknown) => void
  const track = { stop: vi.fn() }
  const getUserMedia = vi.fn(() => new Promise(resolve => { grant = resolve }))
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
  const { result, unmount } = renderHook(() => useMeetingMedia('synthetic-token'))
  act(() => { void result.current.toggle('video', true) })
  unmount()
  await act(async () => { grant({ getTracks: () => [track] }) })
  expect(track.stop).toHaveBeenCalledOnce()
})
