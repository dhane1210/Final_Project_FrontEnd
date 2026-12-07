// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'

const originalAdapter = apiClient.defaults.adapter
const assessmentPath = '/patient/assessments'

function open(path: string, role?: 'USER' | 'DOCTOR') {
  if (role) sessionStorage.setItem('mindful-session', 'synthetic-token')
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: config.url === '/users/me' ? { id: 1, username: 'Synthetic account', role } : [],
  }))
  apiClient.defaults.adapter = adapter
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}>
    <AuthProvider><App /></AuthProvider>
  </MemoryRouter></QueryClientProvider>)
  return adapter
}

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  apiClient.defaults.adapter = originalAdapter
})

it('opens the unavailable page from patient navigation without an assessment request', async () => {
  const requests = open('/patient', 'USER')
  const navigation = await screen.findByRole('navigation', { name: 'Community menu' })
  const link = within(navigation).getByRole('link', { name: 'Wellbeing assessments' })
  expect(link.getAttribute('href')).toBe(assessmentPath)
  fireEvent.click(link)
  await screen.findByRole('heading', { name: 'Wellbeing assessments' })
  expect(screen.getByText('Assessments are currently unavailable')).toBeDefined()
  expect(screen.getByText(/do not provide a medical diagnosis/)).toBeDefined()
  expect(screen.queryByRole('form')).toBeNull()
  expect(requests.mock.calls.some(([config]) => config.url?.startsWith('/quiz'))).toBe(false)
})

it.each([
  { role: undefined, heading: 'Welcome back' },
  { role: 'DOCTOR' as const, heading: 'Doctor workspace' },
])('keeps the assessment page patient-only for $heading', async ({ role, heading }) => {
  open(assessmentPath, role)
  await screen.findByRole('heading', { name: heading })
  expect(screen.queryByRole('heading', { name: 'Wellbeing assessments' })).toBeNull()
  expect(screen.queryByRole('link', { name: 'Wellbeing assessments' })).toBeNull()
})
