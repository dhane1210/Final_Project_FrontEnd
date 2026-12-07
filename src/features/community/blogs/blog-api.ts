import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { patientQuery } from '@/features/patient/patient-api'
import { communityPath, type CommunityWorkspace } from '../community-api'

const blogSchema = z.object({
  id: z.number(),
  communityId: z.number(),
  title: z.string(),
  content: z.string(),
  anonymous: z.boolean().nullish(),
  authorId: z.number().nullish(),
  authorName: z.string().nullish(),
  createdAt: z.string(),
}).transform(blog => blog.anonymous ? { ...blog, authorId: null, authorName: 'Anonymous' } : blog)

export type Blog = z.infer<typeof blogSchema>
export const blogDirectoryPath = (communityId: number, workspace?: CommunityWorkspace) => `${communityPath(communityId, workspace)}/blogs`
export const blogPath = (communityId: number, blogId: number, workspace?: CommunityWorkspace) => `${blogDirectoryPath(communityId, workspace)}/${blogId}`

export const blogsQuery = (accountId: number, communityId: number) =>
  patientQuery(accountId, ['blogs', communityId], `/blogs/community/${communityId}`, z.array(blogSchema), true)

export const ownedBlogIds = (accountId: number) =>
  patientQuery(accountId, ['owned-blogs'], '/blogs/mine',
    z.array(z.object({ id: z.number() })).transform(blogs => blogs.map(blog => blog.id)))

export const blogQuery = (accountId: number, communityId: number, blogId: number) => queryOptions({
  queryKey: ['patient', accountId, 'blog', communityId, blogId],
  queryFn: async ({ signal }) => {
    const { data } = await apiClient.get(`/blogs/${blogId}`, { signal, verifySessionOnUnauthorized: true })
    return blogSchema.refine(blog => blog.id === blogId && blog.communityId === communityId).parse(data)
  },
  retry: false,
})

export async function publishBlog(values: { title: string; content: string; communityId: number; anonymous: boolean }) {
  const { data } = await apiClient.post('/blogs', values, { verifySessionOnUnauthorized: true })
  return z.object({ id: z.number() }).parse(data)
}
