// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AccountLanding } from '@/features/auth/AccountLanding'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'

const savedAdapter = apiClient.defaults.adapter
const account = { id: 12, username: 'Synthetic patient', role: 'USER' }
const garden = { id: 4, name: 'Garden circle', topicTag: 'Outdoors', description: 'Share gardening ideas.', createdBy: 8 }
const reading = { id: 5, name: 'Reading circle', topicTag: 'Books', createdBy: 9 }

function open(path: string, handle: (request: InternalAxiosRequestConfig) => unknown, role = 'USER') {
  sessionStorage.setItem('mindful-session', 'synthetic-token')
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, headers: {}, status: 200, statusText: 'OK',
    data: config.url === '/users/me' ? { ...account, role } : handle(config),
  }))
  apiClient.defaults.adapter = adapter
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}>
    <AuthProvider><Routes>
      <Route path="/patient/communities" element={<AccountLanding role="USER" community="directory" />} />
      <Route path="/patient/communities/:communityId" element={<AccountLanding role="USER" community="detail" />} />
      <Route path="/doctor" element={<AccountLanding role="DOCTOR" />} />
    </Routes></AuthProvider>
  </MemoryRouter></QueryClientProvider>)
  return adapter
}

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  apiClient.defaults.adapter = savedAdapter
})

it('filters actual directory entries by name and topic and opens a detail by ID', async () => {
  open('/patient/communities', ({ url }) => {
    if (url === '/communities') return [garden, reading]
    if (url === '/communities/4') return garden
    if (url === '/doctors/8') return { user: { username: 'Group creator' } }
    return []
  })
  await screen.findByRole('heading', { name: garden.name })
  fireEvent.change(screen.getByLabelText('Search communities'), { target: { value: 'GARDEN' } })
  expect(screen.queryByText(reading.name)).toBeNull()
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'Books' } })
  expect(screen.getByText('No matching communities')).toBeDefined()
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'Outdoors' } })
  fireEvent.click(screen.getByRole('link', { name: /Garden circle/ }))
  await screen.findByRole('heading', { name: garden.name })
  await screen.findByText('Created by Group creator')
})

it('joins as the current account and refreshes membership even when creator lookup fails', async () => {
  let joined = false
  const adapter = open('/patient/communities/4', (config) => {
    const { url, method } = config
    if (url === '/communities/4') return garden
    if (url === '/doctors/8') throw new AxiosError('Creator unavailable', undefined, config, undefined, {
      data: {}, status: 401, statusText: '', headers: {}, config,
    })
    if (url === '/communities/joined') return joined ? [garden] : []
    if (url === '/communities/4/join' && method === 'post') {
      joined = true
      return 'Joined community successfully'
    }
    throw new Error('Unexpected request')
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Join community' }))
  await screen.findByText('Joined')
  expect(adapter.mock.calls.filter(([config]) => config.url === '/communities/joined')).toHaveLength(2)
  const request = adapter.mock.calls.find(([config]) => config.method === 'post')?.[0]
  expect(request?.url).toBe('/communities/4/join')
  expect(request?.headers.get('Authorization')).toBe('Bearer synthetic-token')
  expect(screen.queryByRole('button', { name: /leave|join community/i })).toBeNull()
})

it('rejects invalid IDs before querying community endpoints', async () => {
  const adapter = open('/patient/communities/-2', () => [])
  await screen.findByText('Community unavailable')
  expect(adapter).toHaveBeenCalledTimes(1)
})

it('keeps doctors outside patient community routes', async () => {
  const adapter = open('/patient/communities/4', () => [], 'DOCTOR')
  await screen.findByRole('heading', { name: 'Doctor workspace' })
  expect(adapter).toHaveBeenCalledTimes(1)
})
