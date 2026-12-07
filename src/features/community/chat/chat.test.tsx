// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { io } from 'socket.io-client'
import { AccountLanding } from '@/features/auth/AccountLanding'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'
import { chatHistoryKey } from './chat-api'

vi.mock('socket.io-client', () => ({ io: vi.fn() }))

const previousAdapter = apiClient.defaults.adapter
const account = { id: 12, username: 'Synthetic member', role: 'USER' }
const roomId = 'community-4'
const roomPath = '/patient/communities/4/chat'
const sample = { id: 1, roomId, userId: 7, username: 'Synthetic creator', message: 'Initial history',
  timestamp: '2026-06-01T10:00:00Z', communityId: 4 }

class ChatSocket {
  connected = false
  active = true
  handlers = new Map<string, (...args: unknown[]) => void>()
  joinResponse: Promise<unknown> = Promise.resolve({ success: true, roomID: roomId })
  sendResponse: Promise<unknown> = Promise.resolve({ success: true, message: { ...sample, id: 3, userId: account.id, message: 'My draft 🐈' } })
  connect = vi.fn(() => this)
  disconnect = vi.fn(() => this)
  emitWithAck = vi.fn((event: string) => event === 'join chat room' ? this.joinResponse : this.sendResponse)
  timeout = vi.fn(() => this)
  volatile = this
  on(event: string, handler: (...args: unknown[]) => void) { this.handlers.set(event, handler); return this }
  off(event: string) { this.handlers.delete(event); return this }
  trigger(event: string, ...args: unknown[]) {
    if (event === 'connect') this.connected = true
    if (event === 'disconnect') this.connected = false
    return act(async () => { this.handlers.get(event)?.(...args) })
  }
}

function start({ role = 'USER', creator = 7, path = roomPath } = {}) {
  const socket = new ChatSocket()
  vi.mocked(io).mockReturnValue(socket as unknown as ReturnType<typeof io>)
  const history = vi.fn<(config: InternalAxiosRequestConfig) => unknown>(() => [sample])
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  sessionStorage.setItem('mindful-session', 'synthetic-token')
  apiClient.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, headers: {}, status: 200, statusText: 'OK', data: config.url === '/users/me' ? { ...account, role }
      : config.url?.startsWith('/chat/') ? await history(config)
      : { id: Number(config.url?.split('/').at(-1)), name: 'Synthetic community', createdBy: creator },
  }))
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><AuthProvider>
    <Link to="/patient/communities/5/chat">Switch room</Link>
    <Routes>
      <Route path="/patient/communities/:communityId/chat" element={<AccountLanding role="USER" community="chat" />} />
      <Route path="/doctor/communities/:communityId/chat" element={<AccountLanding role="DOCTOR" community="chat" />} />
      <Route path="/login" element={<p>Signed out</p>} />
    </Routes>
  </AuthProvider></MemoryRouter></QueryClientProvider>)
  return { socket, history, client }
}

const draft = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' })
const sendButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Send message' })
const writes = (socket: ChatSocket) => socket.emitWithAck.mock.calls.filter(([event]) => event === 'send chat message')

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  apiClient.defaults.adapter = previousAdapter
  vi.resetAllMocks()
})

it('waits for room authorization before requesting history or enabling sends and merges late history with live events', async () => {
  const { socket, history } = start()
  let allowJoin!: (value: unknown) => void
  let finishHistory!: (value: unknown) => void
  socket.joinResponse = new Promise(resolve => { allowJoin = resolve })
  history.mockImplementation(() => new Promise(resolve => { finishHistory = resolve }))
  await screen.findByText('Connecting to chat…')
  expect(io).toHaveBeenCalledWith('http://127.0.0.1:8001', expect.objectContaining({ auth: { token: 'synthetic-token' } }))
  await socket.trigger('connect')
  fireEvent.change(draft(), { target: { value: 'My draft 🐈' } })
  expect(sendButton().disabled).toBe(true)
  expect(history).not.toHaveBeenCalled()
  expect(socket.emitWithAck).toHaveBeenCalledWith('join chat room', { roomID: roomId })
  await act(async () => { allowJoin({ success: true, roomID: roomId }) })
  await waitFor(() => expect(history).toHaveBeenCalledTimes(1))
  const live = { ...sample, id: 2, message: 'New live message' }
  await socket.trigger('chat message', live)
  await socket.trigger('chat message', { ...live, roomId: 'community-9', message: 'Wrong room' })
  await act(async () => { finishHistory([sample, live]) })
  expect(await screen.findByText(sample.message)).toBeDefined()
  expect(screen.getAllByText(live.message)).toHaveLength(1)
  expect(screen.queryByText('Wrong room')).toBeNull()
  expect(history.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer synthetic-token')
  fireEvent.click(sendButton())
  await screen.findByText('My draft 🐈')
  await socket.trigger('chat message', await socket.sendResponse.then(result => (result as { message: unknown }).message))
  expect(screen.getAllByText('My draft 🐈')).toHaveLength(1)
  expect(draft().value).toBe('')
  expect(socket.emitWithAck).toHaveBeenLastCalledWith('send chat message', { roomID: roomId, message: 'My draft 🐈' })
})

it('keeps the draft on acknowledgement timeout, refreshes history, and catches up on reconnect without resending', async () => {
  const { socket, history } = start()
  await screen.findByText('Connecting to chat…')
  await socket.trigger('connect')
  await screen.findByText(sample.message)
  fireEvent.change(draft(), { target: { value: '🐈'.repeat(1000) } })
  expect(screen.getByText(/^1,000 \/ 1,000/)).toBeDefined()
  expect(sendButton().disabled).toBe(false)
  fireEvent.change(draft(), { target: { value: '🐈'.repeat(1001) } })
  expect(sendButton().disabled).toBe(true)
  fireEvent.change(draft(), { target: { value: 'Keep this draft' } })
  socket.sendResponse = Promise.resolve().then(() => { throw new Error('Acknowledgement timeout') })
  fireEvent.click(sendButton())
  await screen.findByText(/Delivery could not be confirmed/)
  await waitFor(() => expect(history).toHaveBeenCalledTimes(2))
  expect(draft().value).toBe('Keep this draft')
  await socket.trigger('disconnect')
  expect(await screen.findByText(/Disconnected. Reconnecting/)).toBeDefined()
  expect(sendButton().disabled).toBe(true)
  history.mockReturnValue([sample, { ...sample, id: 2, message: 'Arrived while offline' }])
  await socket.trigger('connect')
  await screen.findByText('Arrived while offline')
  expect(screen.getAllByText(sample.message)).toHaveLength(1)
  expect(writes(socket)).toHaveLength(1)
  expect(draft().value).toBe('Keep this draft')
})

it.each(['FORBIDDEN', 'UNAUTHORIZED'])('clears history on %s without ending a valid login', async code => {
  const { socket, client } = start()
  await screen.findByText('Connecting to chat…')
  await socket.trigger('connect')
  await screen.findByText(sample.message)
  fireEvent.change(draft(), { target: { value: 'Draft after removal' } })
  socket.sendResponse = Promise.resolve({ success: false, code: 'NOT_JOINED' })
  socket.joinResponse = Promise.resolve({ success: false, code })
  fireEvent.click(sendButton())
  await screen.findByText(/current community members and the creator/)
  expect(screen.queryByText(sample.message)).toBeNull()
  expect(client.getQueryData(chatHistoryKey(account.id, roomId))).toBeUndefined()
  expect(socket.disconnect).toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeDefined()
  expect(writes(socket)).toHaveLength(1)
})

it('uses the professional shell for a doctor creator and clears sockets, listeners and history on sign-out', async () => {
  const { socket, client } = start({ path: '/doctor/communities/4/chat', role: 'DOCTOR', creator: account.id })
  expect(await screen.findByRole('heading', { name: 'Manage communities' })).toBeDefined()
  await screen.findByText('Connecting to chat…')
  await socket.trigger('connect')
  await screen.findByText(sample.message)
  fireEvent.change(draft(), { target: { value: 'Private unsent draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await screen.findByText('Signed out')
  expect(socket.disconnect).toHaveBeenCalled()
  expect(socket.handlers.size).toBe(0)
  expect(client.getQueryData(chatHistoryKey(account.id, roomId))).toBeUndefined()
})

it('cancels old history and clears the draft when switching rooms in the same workspace', async () => {
  const { socket, history, client } = start()
  let finishHistory!: (value: unknown) => void
  history.mockImplementation(() => new Promise(resolve => { finishHistory = resolve }))
  await screen.findByText('Connecting to chat…')
  await socket.trigger('connect')
  await screen.findByText('Loading message history…')
  await waitFor(() => expect(history).toHaveBeenCalledTimes(1))
  fireEvent.change(draft(), { target: { value: 'Draft for first room' } })
  const second = new ChatSocket()
  vi.mocked(io).mockReturnValue(second as unknown as ReturnType<typeof io>)
  fireEvent.click(screen.getByRole('link', { name: 'Switch room' }))
  await screen.findByText('Connecting to chat…')
  expect(socket.disconnect).toHaveBeenCalled()
  expect(socket.handlers.size).toBe(0)
  expect(history.mock.calls[0][0].signal?.aborted).toBe(true)
  expect(draft().value).toBe('')
  await act(async () => { finishHistory([sample]) })
  expect(screen.queryByText(sample.message)).toBeNull()
  expect(client.getQueryData(chatHistoryKey(account.id, roomId))).toBeUndefined()
  await second.trigger('connect')
  expect(second.emitWithAck).toHaveBeenCalledWith('join chat room', { roomID: 'community-5' })
})

it('keeps noncreator doctors out of the management chat route', async () => {
  start({ path: '/doctor/communities/4/chat', role: 'DOCTOR' })
  await screen.findByText('Management unavailable')
  expect(io).not.toHaveBeenCalled()
})
