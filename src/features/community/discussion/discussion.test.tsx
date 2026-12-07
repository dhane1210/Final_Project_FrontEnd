// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/client'
import { DiscussionFeed } from './DiscussionFeed'
import { imageQuery, postSchema, uploadPath } from './discussion-api'
import { PostComposer } from './PostComposer'
import { PostImage } from './PostImage'

const originalAdapter = apiClient.defaults.adapter
const post = { id: 4, title: 'Evening check-in', body: 'A small win.', authorId: 1, authorName: 'Patient One',
  anonymous: false, createdAt: '2026-01-01T12:00:00Z' }
const stats = { reactionCounts: {}, totalReactions: 0, userReaction: null }

function respond(handler: (config: InternalAxiosRequestConfig) => unknown) {
  const mock = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, data: await handler(config), headers: {}, status: 200, statusText: 'OK',
  }))
  apiClient.defaults.adapter = mock
  return mock
}

function view(component: React.ReactNode, client = new QueryClient()) {
  return render(<QueryClientProvider client={client}>{component}</QueryClientProvider>)
}

afterEach(() => {
  cleanup()
  apiClient.defaults.adapter = originalAdapter
  vi.unstubAllGlobals()
})

it('redacts anonymous authors and keeps protected controls out of the public feed', async () => {
  const request = respond(() => [{ ...post, anonymous: true, imageUrl: '/uploads/example.png' }])
  view(<DiscussionFeed accountId={1} communityId={2} mayInteract={false} />)
  await screen.findByText('Anonymous')
  expect(screen.queryByText('Patient One')).toBeNull()
  expect(postSchema.parse({ ...post, anonymous: true }).authorId).toBeNull()
  expect(screen.queryByRole('button', { name: /Edit post|Comments|Write a post/ })).toBeNull()
  expect(screen.queryByRole('img')).toBeNull()
  expect(request.mock.calls.map(([config]) => config.url)).toEqual(['/posts/community/2'])
})

it('counts UTF-8 bytes and retains the draft after failed multipart submission', async () => {
  const request = respond(() => { throw new Error('Synthetic failure') })
  view(<PostComposer communityId={2} onSaved={vi.fn()} />)
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'My title' } })
  const body = screen.getByLabelText('Post body') as HTMLTextAreaElement
  fireEvent.change(body, { target: { value: '🌱'.repeat(64) } })
  expect(screen.getByText(/256 \/ 255 UTF-8 bytes/)).toBeDefined()
  const publish = screen.getByRole('button', { name: 'Publish post' }) as HTMLButtonElement
  expect(publish.disabled).toBe(true)
  fireEvent.change(body, { target: { value: '🌱 draft' } })
  const upload = screen.getByLabelText('Attach an image')
  fireEvent.change(upload, { target: { files: [new File(['sample'], 'sample.png', { type: 'image/png' })] } })
  fireEvent.click(publish)
  await screen.findByText(/Your draft is still here/)
  const form = request.mock.calls[0][0].data as FormData
  expect((form.get('dto') as Blob).type).toBe('application/json')
  expect((form.get('image') as File).name).toBe('sample.png')
  expect(body.value).toBe('🌱 draft')
})

it('makes anonymous edit controls available only after a successful create in the current cache', async () => {
  let created = false
  respond(({ url, method }) => {
    if (method === 'post') {
      created = true
      return { ...post, anonymous: true, authorId: null }
    }
    if (url === '/posts/community/2') return created ? [{ ...post, anonymous: true, authorId: null }] : []
    return stats
  })
  const first = view(<DiscussionFeed accountId={1} communityId={2} mayInteract />)
  fireEvent.click(screen.getByRole('button', { name: 'Write a post' }))
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: post.title } })
  fireEvent.change(screen.getByLabelText('Post body'), { target: { value: post.body } })
  fireEvent.click(screen.getByLabelText('Post anonymously'))
  fireEvent.click(screen.getByRole('button', { name: 'Publish post' }))
  await screen.findByRole('button', { name: 'Edit post' })
  first.unmount()
  view(<DiscussionFeed accountId={2} communityId={2} mayInteract />)
  await screen.findByText('Anonymous')
  expect(screen.queryByRole('button', { name: 'Edit post' })).toBeNull()
})

it('loads nested replies and sends target-specific reactions', async () => {
  const parent = { id: 8, body: 'Parent message', authorName: 'Member A', createdAt: post.createdAt }
  const request = respond(({ url }) => {
    if (url === '/posts/community/2') return [post]
    if (url === '/comments/post/4') return [{ ...parent, replies: [{ ...parent, id: 9, body: 'Nested reply' }] }]
    return stats
  })
  view(<DiscussionFeed accountId={1} communityId={2} mayInteract />)
  fireEvent.click(await screen.findByRole('button', { name: 'Comments' }))
  const thread = await screen.findByRole('region', { name: 'Comment thread' })
  await within(thread).findByText('Nested reply')
  fireEvent.change(await screen.findByLabelText('Reaction to this post'), { target: { value: 'SUPPORT' } })
  await waitFor(() => expect(request).toHaveBeenCalledWith(expect.objectContaining({
    url: '/reactions', method: 'post', data: '{"type":"SUPPORT","postId":4}',
  })))
})

it('rejects external or malformed image paths and revokes image URLs on unmount', async () => {
  for (const path of ['https://elsewhere.test/uploads/a.png', '//elsewhere.test/uploads/a.png', '/uploads/../a.png',
    '/uploads/a.png?redirect=1', '/uploads/community/%2e%2e']) expect(uploadPath(path)).toBeNull()
  const path = '/uploads/community/12345678-1234-1234-1234-123456789abc.png'
  expect(uploadPath(path)).toBe(path)
  const create = vi.fn(() => 'blob:synthetic')
  const revoke = vi.fn()
  const NativeURL = URL
  vi.stubGlobal('URL', Object.assign(class extends NativeURL {}, { createObjectURL: create, revokeObjectURL: revoke }))
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(imageQuery(1, path).queryKey, new Blob(['example'], { type: 'image/png' }))
  const rendered = view(<PostImage accountId={1} path={path} />, client)
  await screen.findByRole('img')
  rendered.unmount()
  expect(revoke).toHaveBeenCalledWith('blob:synthetic')
})

it('shows a referenced-post deletion error without ending a valid session', async () => {
  const { AxiosError } = await import('axios')
  const { bindApiSession } = await import('@/shared/api/client')
  const signedOut = vi.fn()
  const unbind = bindApiSession(() => 'synthetic-token', () => 1, signedOut)
  const request = respond(config => {
    if (config.method === 'delete') throw new AxiosError('Rejected', undefined, config, undefined, {
      data: {}, status: 401, statusText: '', headers: {}, config,
    })
    if (config.url === '/users/me') return { id: 1 }
    return config.url === '/posts/community/2' ? [post] : stats
  })
  try {
    view(<DiscussionFeed accountId={1} communityId={2} mayInteract />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete post' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm post deletion' }))
    await screen.findByText(/Could not delete this post/)
    expect(screen.getByRole('heading', { name: post.title })).toBeDefined()
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ url: '/users/me' }))
    expect(signedOut).not.toHaveBeenCalled()
  } finally {
    unbind()
  }
})
