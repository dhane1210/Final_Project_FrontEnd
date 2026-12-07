import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { patientQuery } from '@/features/patient/patient-api'

const author = z.object({ authorName: z.string().nullish(), authorId: z.number().nullish() })
export const postSchema = author.extend({
  id: z.number(), title: z.string(), body: z.string(), anonymous: z.boolean(),
  imageUrl: z.string().nullish(), createdAt: z.string(),
}).transform(post => post.anonymous ? { ...post, authorId: null, authorName: 'Anonymous' } : post)
export type Post = z.infer<typeof postSchema>

export type Comment = z.infer<typeof author> & {
  id: number
  body: string
  createdAt: string
  replies?: Comment[] | null
}
export const commentSchema: z.ZodType<Comment> = author.extend({
  id: z.number(), body: z.string(), createdAt: z.string(),
  replies: z.lazy(() => z.array(commentSchema)).nullish(),
})

export const reactionTypes = ['LIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY', 'SUPPORT', 'THANKFUL'] as const
export type Reaction = (typeof reactionTypes)[number]
export type Target = 'post' | 'comment'
const reactionStatsSchema = z.object({
  reactionCounts: z.partialRecord(z.enum(reactionTypes), z.number()),
  totalReactions: z.number(), userReaction: z.enum(reactionTypes).nullish(),
})

export const postsQuery = (account: number, community: number) =>
  patientQuery(account, ['posts', community], `/posts/community/${community}`, z.array(postSchema), true)
export const commentsQuery = (account: number, post: number) =>
  patientQuery(account, ['comments', post], `/comments/post/${post}`, z.array(commentSchema))
export const reactionsQuery = (account: number, target: Target, id: number) =>
  patientQuery(account, ['reaction-stats', target, id], `/reactions/${target}/${id}/stats`, reactionStatsSchema)

export const discussionWrite = { verifySessionOnUnauthorized: true }

export const bodyLimit = 255
export const byteCount = (text: string) => new TextEncoder().encode(text).length
export const imageLimit = 5 * 1024 * 1024

export function postFormData(fields: { title: string; body: string; anonymous: boolean; communityId?: number }, image?: File) {
  const data = new FormData()
  data.append('dto', new Blob([JSON.stringify(fields)], { type: 'application/json' }))
  if (image) data.append('image', image)
  return data
}

export const ownReactionQuery = (account: number, target: Target, id: number) =>
  patientQuery(account, ['own-reaction', target, id], `/reactions/${target}/${id}`, z.array(z.object({ id: z.number() })))

export function uploadPath(path: string) {
  if (/[\r\n]/.test(path)) return null
  const managed = /^\/uploads\/community\/[0-9a-f-]{36}\.(?:jpg|png)$/
  const legacy = /^\/uploads\/([a-zA-Z0-9][a-zA-Z0-9 ._()-]{0,230})$/
  if (managed.test(path)) return path
  const name = legacy.exec(path)?.[1]
  return name && !name.includes('..') ? `/uploads/${encodeURIComponent(name)}` : null
}

export const imageQuery = (accountId: number, path: string) => queryOptions({
  queryKey: ['patient', accountId, 'discussion-image', path],
  queryFn: async ({ signal }) => {
    const safePath = uploadPath(path)
    if (!safePath) throw new Error('Invalid attachment path')
    const { origin } = new URL(apiClient.defaults.baseURL ?? '', window.location.href)
    const response = await apiClient.get<Blob>(safePath, {
      baseURL: origin, responseType: 'blob', signal,
      adapter: 'fetch', fetchOptions: { redirect: 'error' },
    })
    if (!['image/jpeg', 'image/png'].includes(response.data.type)) throw new Error('Invalid attachment type')
    return response.data
  },
  retry: false,
  gcTime: 0,
})
