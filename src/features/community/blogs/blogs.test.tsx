// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/client'
import { CommunityBlogs } from './CommunityBlogs'
import { ownedBlogIds } from './blog-api'

const group = { id: 2, name: 'Reading circle', createdBy: 99 }
const blog = { id: 4, communityId: 2, title: 'A quieter evening', content: 'An article with a second thought.',
  authorId: 1, authorName: 'Private name', anonymous: true, createdAt: '2026-01-01T12:00:00Z' }
const directory = '/patient/communities/2/blogs'
const previousAdapter = apiClient.defaults.adapter

function open(path: string, handle: (request: InternalAxiosRequestConfig) => unknown, accountId = 1, client = new QueryClient()) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, status: 200, statusText: 'OK', headers: {}, data: await handle(config),
  }))
  apiClient.defaults.adapter = adapter
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/patient/communities/:communityId/blogs" element={<CommunityBlogs accountId={accountId} />} />
      <Route path="/patient/communities/:communityId/blogs/:blogId" element={<CommunityBlogs accountId={accountId} />} />
    </Routes>
  </MemoryRouter></QueryClientProvider>)
  return adapter
}

afterEach(() => {
  cleanup()
  apiClient.defaults.adapter = previousAdapter
})

it('links directory entries to the reader without exposing an anonymous byline', async () => {
  open(directory, ({ url }) => {
    if (url === '/communities/2') return group
    if (url === '/blogs/community/2') return [blog]
    if (url === '/blogs/4') return blog
    return []
  })
  fireEvent.click(await screen.findByRole('link', { name: /A quieter evening/ }))
  await screen.findByRole('heading', { level: 1, name: blog.title })
  expect(screen.getByText(blog.content)).toBeDefined()
  expect(screen.getByText('Anonymous')).toBeDefined()
  expect(screen.queryByText('Private name')).toBeNull()
})

it('rejects an invalid article ID without contacting Spring', async () => {
  const request = open(`${directory}/oops`, () => [])
  await screen.findByText('Article unavailable')
  expect(request).not.toHaveBeenCalled()
})

it('rejects an article from a different community', async () => {
  const request = open(`${directory}/4`, () => ({ ...blog, communityId: 3 }))
  await screen.findByText('Article unavailable')
  expect(screen.queryByText(blog.title)).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)
})

it('keeps a failed publish draft, enforces byte limits and retries with the JSON contract', async () => {
  let failing = true
  const request = open(directory, ({ url, method }) => {
    if (url === '/communities/2') return group
    if (url === '/communities/joined') return [group]
    if (url === '/blogs/4') return blog
    if (method === 'post' && failing) throw new Error('Synthetic failure')
    if (method === 'post') return { id: 4 }
    return []
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Write an article' }))
  fireEvent.change(screen.getByLabelText('Article title'), { target: { value: blog.title } })
  const content = screen.getByLabelText('Article content') as HTMLTextAreaElement
  fireEvent.change(content, { target: { value: '🌱'.repeat(64) } })
  const publish = screen.getByRole('button', { name: 'Publish article' }) as HTMLButtonElement
  expect(publish.disabled).toBe(true)
  fireEvent.change(content, { target: { value: blog.content } })
  fireEvent.click(screen.getByLabelText('Publish anonymously'))
  fireEvent.click(publish)
  await screen.findByText(/Your draft is still here/)
  expect(content.value).toBe(blog.content)
  failing = false
  fireEvent.click(publish)
  await screen.findByRole('heading', { level: 1, name: blog.title })
  const mutations = request.mock.calls.map(([config]) => config).filter(config => config.method === 'post')
  expect(mutations).toHaveLength(2)
  expect(mutations[1].url).toBe('/blogs')
  expect(JSON.parse(mutations[1].data)).toEqual({
    title: blog.title, content: blog.content, communityId: 2, anonymous: true,
  })
})

it('uses only authenticated ownership IDs on a direct visit and deletes after confirmation', async () => {
  const client = new QueryClient()
  const request = open(`${directory}/4`, ({ url, method }) => {
    if (method === 'delete') return undefined
    if (url === '/blogs/4') return blog
    if (url === '/blogs/mine') return [blog]
    if (url === '/communities/2') return group
    return []
  }, 1, client)
  fireEvent.click(await screen.findByRole('button', { name: 'Delete article' }))
  expect(client.getQueryData(ownedBlogIds(1).queryKey)).toEqual([blog.id])
  fireEvent.click(screen.getByRole('button', { name: 'Confirm article deletion' }))
  await screen.findByText('No articles yet')
  expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'delete', url: '/blogs/4' }))
})

it('does not carry anonymous ownership to another account', async () => {
  const client = new QueryClient()
  client.setQueryData(ownedBlogIds(1).queryKey, [4])
  open(`${directory}/4`, ({ url }) => url === '/blogs/4' ? blog : [], 2, client)
  await screen.findByRole('heading', { name: blog.title })
  await waitFor(() => expect(client.getQueryData(ownedBlogIds(2).queryKey)).toEqual([]))
  expect(screen.queryByRole('button', { name: 'Delete article' })).toBeNull()
})
