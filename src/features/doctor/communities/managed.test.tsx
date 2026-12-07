// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/client'
import { ManagedCommunity } from './ManagedCommunity'
import { ManagedDirectory } from './ManagedDirectory'
import { doctorCommunities, doctorCommunityStats, doctorProfileQuery } from '../doctor-api'

const originalAdapter = apiClient.defaults.adapter
const owner = 18
const group = { id: 2, name: 'Synthetic group', createdBy: owner, topicTag: 'Support' }
const member = { id: 3, username: 'Synthetic member', role: 'USER', email: 'private@example.test' }
const base = '/doctor/communities'

function open(path: string, respond: (config: InternalAxiosRequestConfig) => unknown, accountId = owner) {
  const client = new QueryClient()
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    status: 200, statusText: 'OK', data: await respond(config), config, headers: {},
  }))
  apiClient.defaults.adapter = adapter
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path={base} element={<ManagedDirectory accountId={accountId} />} />
      <Route path={`${base}/:communityId`} element={<ManagedCommunity accountId={accountId} />} />
      <Route path={`${base}/:communityId/blogs`} element={<ManagedCommunity accountId={accountId} blogs />} />
      <Route path={`${base}/:communityId/blogs/:blogId`} element={<ManagedCommunity accountId={accountId} blogs />} />
    </Routes>
  </MemoryRouter></QueryClientProvider>)
  return { client, adapter }
}

afterEach(() => {
  cleanup()
  apiClient.defaults.adapter = originalAdapter
})

it('keeps a failed creation draft and refreshes directory, dashboard and ranking data after success', async () => {
  let unavailable = true
  const { client, adapter } = open(base, ({ method, url }) => {
    if (method === 'post') {
      if (unavailable) throw new Error('Synthetic failure')
      return group
    }
    return url === '/communities/2' ? group : []
  })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  fireEvent.click(screen.getByRole('button', { name: 'Create community' }))
  const form = screen.getByRole('form', { name: 'Create community' })
  fireEvent.change(within(form).getByLabelText('Community name'), { target: { value: group.name } })
  fireEvent.change(within(form).getByLabelText('Topic tag'), { target: { value: 'Support' } })
  fireEvent.click(within(form).getByRole('button', { name: 'Create community' }))
  await screen.findByText(/Your draft is still here/)
  expect((within(form).getByLabelText('Community name') as HTMLInputElement).value).toBe(group.name)
  unavailable = false
  fireEvent.click(within(form).getByRole('button', { name: 'Create community' }))
  await screen.findByRole('heading', { name: group.name })
  expect(adapter).toHaveBeenCalledWith(expect.objectContaining({
    url: '/communities', method: 'post', data: '{"name":"Synthetic group","description":"","topicTag":"Support"}',
  }))
  for (const options of [doctorCommunities(owner), doctorCommunityStats(owner), doctorProfileQuery(owner)]) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey: options.queryKey })
  }
})

it.each(['/2', '/2/blogs', '/2/blogs/5'])('gates %s before fetching a roster, discussion, or article', async suffix => {
  const { adapter } = open(base + suffix, () => group, 99)
  await screen.findByText('Management unavailable')
  expect(adapter.mock.calls.map(([config]) => config.url)).toEqual(['/communities/2'])
})

it('confirms member removal, refreshes the roster, and excludes private fields', async () => {
  let hasMember = true
  const { adapter } = open(base + '/2', ({ method, url }) => {
    if (url === '/communities/2') return group
    if (url === '/communities/2/members') return hasMember ? [member] : []
    if (method === 'delete') hasMember = false
    return []
  })
  await screen.findByText('Synthetic member')
  expect(screen.queryByText(member.email)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Remove Synthetic member' }))
  expect(adapter.mock.calls.some(([config]) => config.method === 'delete')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Confirm member removal' }))
  await screen.findByText('No members yet')
  expect(adapter).toHaveBeenCalledWith(expect.objectContaining({ url: '/communities/2/members/3', method: 'delete' }))
})

it('shows a blocked deletion and returns to the directory only after a successful retry', async () => {
  let blocked = true
  const { adapter, client } = open(base + '/2', ({ method, url }) => {
    if (method === 'delete' && blocked) throw new Error('Referenced community')
    if (url === '/communities/2') return group
    return []
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Delete community' }))
  expect(adapter.mock.calls.some(([config]) => config.method === 'delete')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Confirm community deletion' }))
  await screen.findByText(/Could not delete this community/)
  expect(screen.getByRole('heading', { name: group.name })).toBeDefined()
  blocked = false
  fireEvent.click(screen.getByRole('button', { name: 'Confirm community deletion' }))
  await screen.findByText('No managed communities')
  await waitFor(() => expect(client.getQueryData(['doctor', owner, 'community-roster', 2])).toBeUndefined())
})

it('reuses the discussion and article reader with professional navigation', async () => {
  const article = { id: 4, communityId: 2, title: 'Synthetic article', content: 'Article text', anonymous: true,
    createdAt: '2026-01-01T12:00:00Z' }
  open(base + '/2', ({ url }) => {
    if (url === '/communities/2') return group
    if (url === '/blogs/community/2') return [article]
    if (url === '/blogs/4') return article
    return []
  })
  await screen.findByRole('button', { name: 'Write a post' })
  fireEvent.click(screen.getByRole('link', { name: 'Blogs' }))
  const link = await screen.findByRole('link', { name: /Synthetic article/ })
  expect(link.getAttribute('href')).toBe(base + '/2/blogs/4')
  fireEvent.click(link)
  await screen.findByText('Article text')
  expect(screen.getByRole('link', { name: 'All articles' }).getAttribute('href')).toBe(base + '/2/blogs')
  expect(screen.queryByRole('button', { name: 'Delete article' })).toBeNull()
})
