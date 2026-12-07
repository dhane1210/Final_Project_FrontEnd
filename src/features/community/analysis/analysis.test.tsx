// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/client'
import { CommunityBlogs } from '../blogs/CommunityBlogs'
import { DiscussionFeed } from '../discussion/DiscussionFeed'
import { AnalysisPanel } from './AnalysisPanel'
import { savedAnalysis } from './analysis-api'

const previousAdapter = apiClient.defaults.adapter
const snapshot = {
  id: 9, sourceId: 4, contentType: 'POST', userId: 1, communityId: 2, prediction: 'Stress',
  confidenceScore: 0.78, createdAt: '2026-01-01T12:00:00Z', analyzedText: 'Synthetic private source',
}
const post = {
  id: 4, title: 'Synthetic post', body: 'Example content', anonymous: false, authorId: 1,
  authorName: 'Synthetic author', createdAt: snapshot.createdAt,
}
const reactionStats = { reactionCounts: {}, totalReactions: 0, userReaction: null }

function respond(handle: (config: InternalAxiosRequestConfig) => unknown) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, headers: {}, status: 200, statusText: 'OK', data: await handle(config),
  }))
  apiClient.defaults.adapter = adapter
  return adapter
}

function view(children: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return { client, ...render(<QueryClientProvider client={client}>{children}</QueryClientProvider>) }
}

function panel() {
  return <AnalysisPanel communityId={2} accountId={1} contentType="POST" sourceId={4} />
}

afterEach(() => {
  cleanup()
  apiClient.defaults.adapter = previousAdapter
})

it('shows only the matching latest snapshot and strips analyzed text and owner ID before caching', async () => {
  respond(() => [
    snapshot,
    { ...snapshot, id: 10, prediction: 'Anxiety', createdAt: '2026-01-02T12:00:00Z' },
    { ...snapshot, id: 11, contentType: 'BLOG', prediction: 'Normal', createdAt: '2026-01-03T12:00:00Z' },
  ])
  const { client } = view(panel())
  fireEvent.click(screen.getByRole('button', { name: 'Private analysis' }))
  await screen.findByText('Anxiety')
  expect(screen.getByText('78%')).toBeDefined()
  expect(screen.queryByText('Normal')).toBeNull()
  expect(screen.queryByText('Stress')).toBeNull()
  expect(screen.queryByText(snapshot.analyzedText)).toBeNull()
  expect(screen.getByText(/may predate edits/)).toBeDefined()
  expect(client.getQueryData(savedAnalysis(1, 2).queryKey)?.[0]).not.toHaveProperty('analyzedText')
  expect(client.getQueryData(savedAnalysis(1, 2).queryKey)?.[0]).not.toHaveProperty('userId')
  expect(client.getQueryData(savedAnalysis(2, 2).queryKey)).toBeUndefined()
})

it('retains saved results during an outage and accepts a manual identifier-only retry', async () => {
  let unavailable = true
  let release: (() => void) | undefined
  let newest = snapshot
  const adapter = respond(config => {
    if (config.method !== 'post') return [newest]
    if (unavailable) throw new AxiosError('Synthetic outage', undefined, config, undefined, {
      config, data: {}, headers: {}, status: 502, statusText: '',
    })
    return new Promise(resolve => {
      release = () => {
        newest = { ...snapshot, id: 10, prediction: 'Anxiety', createdAt: '2026-01-02T12:00:00Z' }
        resolve(newest)
      }
    })
  })
  view(panel())
  fireEvent.click(screen.getByRole('button', { name: 'Private analysis' }))
  await screen.findByText('Stress')
  fireEvent.click(screen.getByRole('button', { name: 'Run analysis again' }))
  await screen.findByText(/MentalBERT is currently unavailable/)
  expect(screen.getByText('Stress')).toBeDefined()
  expect(adapter.mock.calls.filter(([config]) => config.method === 'post')).toHaveLength(1)
  unavailable = false
  const retry = screen.getByRole('button', { name: 'Try analysis again' })
  fireEvent.click(retry)
  fireEvent.click(retry)
  await waitFor(() => expect(release).toBeDefined())
  expect((screen.getByRole('button', { name: 'Analyzing…' }) as HTMLButtonElement).disabled).toBe(true)
  release?.()
  await screen.findByText('Anxiety')
  const writes = adapter.mock.calls.map(([config]) => config).filter(config => config.method === 'post')
  expect(writes).toHaveLength(2)
  expect(writes.every(config => config.url === '/nlp/analyze')).toBe(true)
  expect(JSON.parse(writes[1].data)).toEqual({ sourceId: 4, contentType: 'POST', communityId: 2 })
})

it.each([
  { accountId: 1, mayInteract: false },
  { accountId: 2, mayInteract: true },
])('hides analysis without both authorship and community access', async ({ accountId, mayInteract }) => {
  const adapter = respond(config => config.url?.startsWith('/posts') ? [post] : reactionStats)
  view(<DiscussionFeed accountId={accountId} communityId={2} mayInteract={mayInteract} />)
  await screen.findByRole('heading', { name: post.title })
  expect(screen.queryByRole('button', { name: 'Private analysis' })).toBeNull()
  expect(adapter.mock.calls.some(([config]) => config.url?.startsWith('/nlp'))).toBe(false)
})

it('recovers an owned anonymous post snapshot without exposing the byline or another author’s results', async () => {
  respond(config => {
    if (config.url?.startsWith('/posts')) return [
      { ...post, anonymous: true }, { ...post, id: 5, title: 'Another anonymous post', anonymous: true },
    ]
    if (config.url?.startsWith('/nlp')) return [snapshot]
    return reactionStats
  })
  view(<DiscussionFeed accountId={1} communityId={2} mayInteract />)
  const button = await screen.findByRole('button', { name: 'Private analysis' })
  const card = button.closest('article')!
  expect(within(card).getByText('Anonymous')).toBeDefined()
  expect(screen.queryByText(post.authorName)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Edit post' })).toBeNull()
  fireEvent.click(button)
  await within(card).findByText(snapshot.prediction)
})

it('allows analysis of an owned anonymous blog only after community membership is verified', async () => {
  let permitted = false
  const article = {
    id: 4, communityId: 2, title: 'Synthetic blog', content: 'Example content',
    anonymous: true, authorId: null, createdAt: snapshot.createdAt,
  }
  const adapter = respond(({ url }) => {
    if (url === '/blogs/mine') return [article]
    if (url === '/blogs/4') return article
    if (url === '/communities/2') return { id: 2, createdBy: 3, name: 'Synthetic community' }
    if (url === '/communities/joined') return permitted ? [{ id: 2, name: 'Synthetic community' }] : []
    return []
  })
  const blog = <MemoryRouter initialEntries={['/patient/communities/2/blogs/4']}><Routes>
    <Route path="/patient/communities/:communityId/blogs/:blogId" element={<CommunityBlogs accountId={1} />} />
  </Routes></MemoryRouter>
  const first = view(blog)
  await waitFor(() => expect(adapter).toHaveBeenCalledWith(expect.objectContaining({ url: '/communities/joined' })))
  expect(screen.queryByRole('button', { name: 'Private analysis' })).toBeNull()
  first.unmount()
  permitted = true
  view(blog)
  await screen.findByRole('button', { name: 'Private analysis' })
})
