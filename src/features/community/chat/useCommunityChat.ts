import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useRef, useState } from 'react'
import { authenticatedSocket } from '@/shared/realtime/socket'
import { apiClient } from '@/shared/api/client'
import { chatHistory, isBlankMessage, joinAck, mergeMessages, messageLimit, roomMessage, sendAck, type ChatMessage } from './chat-api'

const serviceUrl = import.meta.env.VITE_CHAT_SERVER?.trim() || 'http://127.0.0.1:8001'
const ackTimeout = 8000
const uncertain = 'Delivery could not be confirmed. Check history once it refreshes before sending again.'
type Connection = 'connecting' | 'joining' | 'connected' | 'reconnecting' | 'unavailable' | 'forbidden' | 'unauthorized'

export function useCommunityChat(accountId: number, roomId: string, token: string) {
  const client = useQueryClient()
  const [connection, setConnection] = useState<Connection>('connecting')
  const [live, setLive] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const actions = useRef<{ send: (message: string) => void; reconnect: () => void; denyAccess: () => void } | null>(null)
  const history = useQuery({ ...chatHistory(accountId, roomId), enabled: connection === 'connected' })
  const status = axios.isAxiosError(history.error) ? history.error.response?.status : undefined

  useEffect(() => {
    const socket = authenticatedSocket(serviceUrl, token, undefined, import.meta.env.VITE_CHAT_PATH?.trim() || undefined)
    const options = chatHistory(accountId, roomId)
    const filter = { queryKey: options.queryKey, exact: true }
    const parseMessage = roomMessage(roomId)
    let active = true
    let joined = false
    let pending = false
    let generation = 0

    const refreshHistory = () => client.fetchQuery(options).catch(() => undefined)
    const add = (message: ChatMessage) => setLive(previous => previous.some(item => item.id === message.id)
      ? previous : [...previous, message])

    function denyAccess(state: 'forbidden' | 'unauthorized', checkSession = false) {
      joined = false
      socket.disconnect()
      client.removeQueries(filter)
      setLive([])
      setDraft('')
      setSendError('')
      setConnection(state)
      if (checkSession) void apiClient.get('/users/me').catch(() => undefined)
    }

    async function join() {
      const attempt = ++generation
      joined = false
      setConnection('joining')
      try {
        const result = joinAck.parse(await socket.timeout(ackTimeout).emitWithAck('join chat room', { roomID: roomId }))
        if (!active || attempt !== generation || !socket.connected) return
        if (!result.success) {
          if (result.code === 'FORBIDDEN' || result.code === 'UNAUTHORIZED') denyAccess('forbidden', result.code === 'UNAUTHORIZED')
          else setConnection('unavailable')
          return
        }
        if (result.roomID !== roomId) {
          setConnection('unavailable')
          return
        }
        joined = true
        setConnection('connected')
        void refreshHistory()
      } catch {
        if (active && attempt === generation && socket.connected) setConnection('unavailable')
      }
    }

    function disconnected() {
      joined = false
      generation++
      void client.cancelQueries(filter)
      setConnection(socket.active ? 'reconnecting' : 'unavailable')
    }

    function connectError(error: Error & { data?: { code?: string } }) {
      if (error.data?.code === 'UNAUTHORIZED') denyAccess('unauthorized', true)
      else setConnection(socket.active ? 'reconnecting' : 'unavailable')
    }

    function received(payload: unknown) {
      const parsed = parseMessage.safeParse(payload)
      if (active && joined && parsed.success) add(parsed.data)
    }

    async function send(message: string) {
      if (!joined || !socket.connected || pending || isBlankMessage(message) || [...message].length > messageLimit) return
      pending = true
      setSending(true)
      setSendError('')
      try {
        // Drop an unsent packet if the transport closes instead of queuing a write across reconnects.
        const result = sendAck.parse(await socket.volatile.timeout(ackTimeout)
          .emitWithAck('send chat message', { roomID: roomId, message }))
        if (!active) return
        if (result.success) {
          const saved = parseMessage.parse(result.message)
          if (saved.userId !== accountId || saved.message !== message) throw new Error('Unexpected acknowledgement')
          add(saved)
          setDraft(current => current === message ? '' : current)
        } else if (result.code === 'FORBIDDEN' || result.code === 'UNAUTHORIZED') {
          denyAccess('forbidden', result.code === 'UNAUTHORIZED')
        } else if (result.code === 'NOT_JOINED') {
          setSendError('The room connection changed. Your draft is still here.')
          if (socket.connected) void join()
        } else if (result.code === 'UPSTREAM_ERROR') {
          setSendError(uncertain)
          if (joined) await refreshHistory()
        } else {
          setSendError('Could not send your message. Check your draft and try again.')
        }
      } catch {
        if (!active) return
        setSendError(uncertain)
        if (joined) await refreshHistory()
      } finally {
        pending = false
        if (active) setSending(false)
      }
    }

    actions.current = {
      denyAccess: () => denyAccess('forbidden'),
      send: message => { void send(message) },
      reconnect: () => {
        if (socket.connected) void join()
        else {
          setConnection('connecting')
          socket.connect()
        }
      },
    }
    socket.on('connect', join).on('connect_error', connectError).on('disconnect', disconnected).on('chat message', received)
    socket.connect()
    return () => {
      active = false
      actions.current = null
      socket.off('connect', join).off('connect_error', connectError).off('disconnect', disconnected).off('chat message', received)
      socket.disconnect()
      client.removeQueries(filter)
    }
  }, [accountId, client, roomId, token])

  useEffect(() => {
    if (status === 403 || status === 401) actions.current?.denyAccess()
  }, [status])

  const accessDenied = status === 403 || status === 401 || connection === 'forbidden' || connection === 'unauthorized'
  return {
    connection: status === 403 || status === 401 ? 'forbidden' : connection,
    messages: accessDenied ? [] : mergeMessages(history.data ?? [], live),
    history,
    draft: accessDenied ? '' : draft,
    setDraft,
    sending,
    sendError,
    send: () => actions.current?.send(draft),
    reconnect: () => actions.current?.reconnect(),
  }
}
