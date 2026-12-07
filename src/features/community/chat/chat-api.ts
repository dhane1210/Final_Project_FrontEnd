import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'

export const messageLimit = 1000
// eslint-disable-next-line no-control-regex -- Match Spring's String.isBlank(), including its control separators.
const javaBlank = /^[\t-\r\x1c-\x1f \u1680\u2000-\u2006\u2008-\u200a\u2028\u2029\u205f\u3000]*$/u
export const isBlankMessage = (message: string) => javaBlank.test(message)

const messageDto = z.object({
  id: z.int().positive(),
  roomId: z.string(),
  userId: z.int().positive(),
  username: z.string(),
  message: z.string(),
  timestamp: z.iso.datetime({ offset: true }),
  communityId: z.int().positive(),
})

export type ChatMessage = z.infer<typeof messageDto>
export const roomMessage = (roomId: string) => messageDto.refine(message =>
  message.roomId === roomId && `community-${message.communityId}` === roomId)

export const chatHistoryKey = (accountId: number, roomId: string) => ['community-chat', accountId, roomId] as const

export const chatHistory = (accountId: number, roomId: string) => queryOptions({
  queryKey: chatHistoryKey(accountId, roomId),
  queryFn: async ({ signal }) => z.array(roomMessage(roomId)).parse(
    (await apiClient.get(`/chat/room/${roomId}`, { signal, verifySessionOnUnauthorized: true })).data),
  staleTime: 0,
  retry: false,
})

export function mergeMessages(history: ChatMessage[], live: ChatMessage[]) {
  const byId = new Map([...history, ...live].map(message => [message.id, message]))
  return [...byId.values()].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp) || a.id - b.id)
}

export const joinAck = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), roomID: z.string() }),
  z.object({ success: z.literal(false), code: z.string() }),
])

export const sendAck = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), message: z.unknown() }),
  z.object({ success: z.literal(false), code: z.string() }),
])
