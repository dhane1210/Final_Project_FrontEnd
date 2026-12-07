// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AccountLanding } from '@/features/auth/AccountLanding'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'
import { doctorAppointments } from './doctor-api'
import { DoctorDashboard } from './DoctorDashboard'

const originalAdapter = apiClient.defaults.adapter
const doctor = { id: 8, username: 'Synthetic clinician', role: 'DOCTOR' as const }
const profile = { id: 8, user: { username: doctor.username }, specialty: 'Counseling', licenseNo: 'DEMO-LICENSE',
  badgeTier: 'EXPERT', totalPoints: 320 }
const date = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 19)
const visits = [
  { id: 1, doctorId: 8, scheduledAt: date(4), status: 'PENDING', hospital: { name: 'Fourth clinic' } },
  { id: 2, doctorId: 8, scheduledAt: date(2), status: 'PENDING', hospital: { name: 'Second clinic' } },
  { id: 3, doctorId: 8, scheduledAt: date(1), status: 'CONFIRMED', hospital: { name: 'First clinic' },
    userId: 7, userName: 'Synthetic patient', reason: 'Private reason', notes: 'Private notes' },
  { id: 4, doctorId: 8, scheduledAt: date(3), status: 'CONFIRMED', hospital: { name: 'Third clinic' } },
  { id: 5, doctorId: 8, scheduledAt: date(1), status: 'CANCELLED', hospital: { name: 'Cancelled clinic' } },
  { id: 6, doctorId: 8, scheduledAt: date(-2), status: 'CONFIRMED', hospital: { name: 'Past clinic' } },
]

function respond(handle: (url: string) => unknown) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, status: 200, statusText: 'OK', headers: {}, data: await handle(config.url ?? ''),
  }))
  apiClient.defaults.adapter = adapter
  return adapter
}

function doctorResponse(url: string) {
  switch (url) {
    case '/users/me': return doctor
    case '/doctors/8': return profile
    case '/doctors/8/stats': return { totalCommunities: 1, totalMembers: 4, totalPatients: 3 }
    case '/communities/mine': return [{ id: 2, name: 'Synthetic group', topicTag: 'Support' }]
    case '/appointments/doctor/stats': return {
      totalAppointments: 6, pendingAppointments: 2, confirmedAppointments: 3, completedAppointments: 0, cancelledAppointments: 1,
    }
    case '/appointments/doctor/my-appointments': return visits
    default: throw new Error('Unexpected request')
  }
}

function open(path: string, client = new QueryClient()) {
  sessionStorage.setItem('mindful-session', 'synthetic-token')
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>
    <AuthProvider><Routes>
      <Route path="/doctor" element={<AccountLanding role="DOCTOR" />} />
      <Route path="/doctor/profile" element={<AccountLanding role="DOCTOR" profile />} />
      <Route path="/patient" element={<h1>Patient workspace</h1>} />
      <Route path="/login" element={<h1>Sign in</h1>} />
    </Routes></AuthProvider>
  </MemoryRouter></QueryClientProvider>)
}

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  apiClient.defaults.adapter = originalAdapter
})

it('labels membership counts, shows only the three next appointments, and strips patient fields before caching', async () => {
  respond(doctorResponse)
  const client = new QueryClient()
  open('/doctor', client)
  await screen.findByText('Synthetic group')
  expect(await screen.findByText('Unique community members')).toBeDefined()
  const schedule = screen.getByRole('region', { name: 'Upcoming appointments' })
  await within(schedule).findByText('First clinic')
  expect(within(schedule).getAllByRole('listitem').map(row => row.querySelector('p')?.textContent))
    .toEqual(['First clinic', 'Second clinic', 'Third clinic'])
  expect(screen.queryByText(/Synthetic patient|Private reason|Private notes/)).toBeNull()
  const cached = client.getQueryData(doctorAppointments(8).queryKey)
  expect(cached?.find(item => item.id === 3)).toEqual({
    id: 3, doctorId: 8, scheduledAt: visits[2].scheduledAt, status: 'CONFIRMED', hospital: { name: 'First clinic' },
  })
})

it('opens the read-only profile with badge and ranking points and clears cached account data on sign-out', async () => {
  respond(doctorResponse)
  const client = new QueryClient()
  open('/doctor', client)
  await screen.findByText('First clinic')
  fireEvent.click(screen.getByRole('link', { name: 'View profile' }))
  await screen.findByText('DEMO-LICENSE')
  expect(screen.getByText('Expert')).toBeDefined()
  expect(screen.getByText('320')).toBeDefined()
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await screen.findByRole('heading', { name: 'Sign in' })
  const remaining = client.getQueriesData({ queryKey: ['doctor', 8] })
  expect(remaining.every(([, data]) => data === undefined)).toBe(true)
})

it('keeps community and metric sections visible when appointments fail and supports an independent retry', async () => {
  let failed = true
  respond(url => {
    if (url === '/appointments/doctor/my-appointments') {
      if (failed) throw new Error('Synthetic schedule failure')
      return []
    }
    return doctorResponse(url)
  })
  open('/doctor')
  const retry = await screen.findByRole('button', { name: 'Retry appointments' })
  expect(screen.getByText('Synthetic group')).toBeDefined()
  expect(screen.getByText('Total appointments')).toBeDefined()
  failed = false
  fireEvent.click(retry)
  await screen.findByText('No upcoming appointments')
})

it('redirects patients away from both doctor routes before loading provider data', async () => {
  const adapter = respond(() => ({ ...doctor, role: 'USER' }))
  const overview = open('/doctor')
  await screen.findByRole('heading', { name: 'Patient workspace' })
  overview.unmount()
  open('/doctor/profile')
  await screen.findByRole('heading', { name: 'Patient workspace' })
  expect(adapter.mock.calls.map(([config]) => config.url)).toEqual(['/users/me', '/users/me'])
})

it('cancels an in-flight schedule read and separates doctor cache entries', async () => {
  const adapter = respond(url => url === '/appointments/doctor/my-appointments' ? new Promise(() => {}) : doctorResponse(url))
  const client = new QueryClient()
  const previous = doctorAppointments(11).queryKey
  client.setQueryData(previous, [])
  const view = render(<QueryClientProvider client={client}><MemoryRouter>
    <DoctorDashboard account={doctor} />
  </MemoryRouter></QueryClientProvider>)
  await waitFor(() => expect(adapter).toHaveBeenCalledWith(expect.objectContaining({ url: '/appointments/doctor/my-appointments' })))
  const request = adapter.mock.calls.find(([config]) => config.url === '/appointments/doctor/my-appointments')?.[0]
  view.unmount()
  expect(request?.signal?.aborted).toBe(true)
  expect(client.getQueryData(doctorAppointments(8).queryKey)).toBeUndefined()
  expect(client.getQueryData(previous)).toEqual([])
})
