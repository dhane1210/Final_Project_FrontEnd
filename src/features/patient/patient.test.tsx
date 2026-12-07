// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/client'
import { AccountLanding } from '@/features/auth/AccountLanding'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { PatientDashboard } from './PatientDashboard'

const patient = { id: 1, username: 'Sample patient', role: 'USER' as const }
const profile = { ...patient, email: 'sample@example.test', createdAt: '2025-01-01T12:00:00Z' }
const originalAdapter = apiClient.defaults.adapter
const tomorrow = new Date(Date.now() + 86400000).toISOString()
const groups = [{ id: 11, name: 'Garden group' }, { id: 12, name: 'Reading group' }]
const visits = [
  { id: 1, doctorName: 'Sample clinician', scheduledAt: tomorrow.slice(0, 19), status: 'CONFIRMED', hospital: { name: 'Sample clinic' } },
  { id: 2, doctorName: 'Cancelled clinician', scheduledAt: tomorrow.slice(0, 19), status: 'CANCELLED' },
  { id: 3, doctorName: 'Past clinician', scheduledAt: '2025-01-01T12:00:00', status: 'PENDING' },
]

function respond(handler: (url: string) => unknown) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    status: 200, statusText: 'OK', headers: {}, config, data: await handler(config.url ?? ''),
  }))
  apiClient.defaults.adapter = adapter
  return adapter
}

function workspace(path: string) {
  sessionStorage.setItem('mindful-session', 'synthetic-token')
  const queries = new QueryClient()
  render(<QueryClientProvider client={queries}><MemoryRouter initialEntries={[path]}>
    <AuthProvider><Routes>
      <Route path="/patient" element={<AccountLanding role="USER" />} />
      <Route path="/patient/profile" element={<AccountLanding role="USER" profile />} />
      <Route path="/doctor" element={<AccountLanding role="DOCTOR" />} />
      <Route path="/login" element={<h1>Sign in</h1>} />
    </Routes></AuthProvider>
  </MemoryRouter></QueryClientProvider>)
}

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  apiClient.defaults.adapter = originalAdapter
})

it('renders real response fields and keeps successful meetings when another group fails', async () => {
  let failing = true
  let successfulReads = 0
  respond(url => {
    if (url === '/users/me') return profile
    if (url === '/communities/joined') return groups
    if (url === '/appointments/mine') return visits
    if (url.endsWith('/11')) {
      successfulReads++
      return [
        { id: 1, title: 'Check-in circle', startTime: tomorrow, isActive: true },
        { id: 2, title: 'Past circle', startTime: '2025-01-01T12:00:00Z', isActive: true },
      ]
    }
    if (failing) throw new Error('Synthetic failure')
    return [{ id: 3, title: 'Reading meetup', startTime: tomorrow, isActive: true }]
  })
  workspace('/patient')
  await screen.findByText('Sample clinic')
  await screen.findByText('Check-in circle')
  await screen.findByRole('heading', { name: 'Garden group' })
  expect(screen.queryByText('Cancelled clinician')).toBeNull()
  expect(screen.queryByText('Past clinician')).toBeNull()
  expect(screen.queryByText('Past circle')).toBeNull()
  const retry = await screen.findByRole('button', { name: /retry community meetings/i })
  failing = false
  fireEvent.click(retry)
  await screen.findByText('Reading meetup')
  expect(successfulReads).toBe(1)
})

it('renders independent empty states and skips meeting requests without memberships', async () => {
  const adapter = respond(url => url === '/users/me' ? profile : [])
  workspace('/patient')
  await screen.findByText('No joined communities')
  await screen.findByText('No upcoming appointments')
  await screen.findByText('No upcoming community meetings')
  expect(adapter.mock.calls.some(([config]) => config.url?.startsWith('/meetings/'))).toBe(false)
})

it('loads a read-only profile and routes anonymous visits to sign-in', async () => {
  respond(() => profile)
  workspace('/patient/profile')
  await screen.findByText(profile.email)
  await screen.findByText('Member since')
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBe('page')
  cleanup()
  workspace('/patient/profile')
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
  await screen.findByRole('heading', { name: 'Sign in' })
})

it('redirects doctors away from the patient profile', async () => {
  const adapter = respond(() => ({ ...profile, role: 'DOCTOR' }))
  workspace('/patient/profile')
  await screen.findByRole('heading', { name: 'Doctor workspace' })
  expect(adapter).toHaveBeenCalledTimes(1)
  expect(screen.queryByText(profile.email)).toBeNull()
})

it('cancels reads when leaving and keeps patient query keys isolated', async () => {
  const adapter = respond(url => url === '/communities/joined' ? groups : new Promise(() => {}))
  const queries = new QueryClient()
  const view = render(<QueryClientProvider client={queries}><MemoryRouter><PatientDashboard account={patient} /></MemoryRouter></QueryClientProvider>)
  await screen.findByRole('heading', { name: 'Garden group' })
  const requests = adapter.mock.calls.map(([config]) => config)
  view.unmount()
  expect(requests.find(config => config.url === '/appointments/mine')?.signal?.aborted).toBe(true)
  expect(queries.getQueryData(['patient', 2, 'communities'])).toBeUndefined()
  queries.clear()
})
