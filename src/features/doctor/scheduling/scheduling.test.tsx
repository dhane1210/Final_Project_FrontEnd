// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AccountLanding } from '@/features/auth/AccountLanding'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'
import { DoctorAppointments } from './DoctorAppointments'
import { DoctorScheduling } from './DoctorScheduling'
import { doctorAvailability, managedAppointments } from './scheduling-api'

const oldAdapter = apiClient.defaults.adapter
const hospital = { id: 1, name: 'Synthetic clinic' }
const otherHospital = { id: 2, name: 'Other clinic' }
const hospitalUrl = '/appointments/doctor/hospitals'
const availableUrl = '/appointments/doctor/availability'
const nextDay = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
const start = `${nextDay}T10:00`
const end = `${nextDay}T11:00`
const slot = { id: 5, doctorId: 8, hospital, startTime: start, endTime: end, isAvailable: true }
const pending = { id: 9, doctorId: 8, hospital, scheduledAt: start, status: 'PENDING',
  userName: 'Synthetic patient', notes: 'Existing note', userId: 10, reason: 'Private reason' }

function respond(fn: (config: InternalAxiosRequestConfig) => unknown) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, headers: {}, status: 200, statusText: 'OK', data: await fn(config),
  }))
  apiClient.defaults.adapter = adapter
  return adapter
}

function rejected(config: InternalAxiosRequestConfig, status: number) {
  throw new AxiosError('Synthetic rejection', undefined, config, undefined, {
    config, data: {}, headers: {}, status, statusText: '',
  })
}

function view(element: React.ReactNode) {
  const client = new QueryClient()
  const rendered = render(<QueryClientProvider client={client}>{element}</QueryClientProvider>)
  return { client, ...rendered }
}

afterEach(() => {
  cleanup()
  apiClient.defaults.adapter = oldAdapter
  sessionStorage.clear()
})

it('adds an existing hospital and requires confirmation before removal', async () => {
  let links = [hospital]
  const adapter = respond(({ url, method }) => {
    if (url === hospitalUrl) return links
    if (url === '/hospitals') return [hospital, otherHospital]
    if (method === 'post') links = [hospital, otherHospital]
    if (method === 'delete') links = [hospital]
    return []
  })
  view(<DoctorScheduling accountId={8} />)
  const associations = screen.getByRole('region', { name: 'Hospital associations' })
  fireEvent.change(await within(associations).findByLabelText('Hospital to add'), { target: { value: '2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Remove Other clinic' }))
  expect(adapter.mock.calls.some(([config]) => config.method === 'delete')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Confirm hospital removal' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove Other clinic' })).toBeNull())
  expect(adapter).toHaveBeenCalledWith(expect.objectContaining({ url: hospitalUrl + '/2', method: 'delete' }))
})

it('sends wall-clock slot values, preserves a conflicting draft, and does not retry the write', async () => {
  let conflict = true
  let slots: typeof slot[] = []
  const adapter = respond(config => {
    if (config.url === '/hospitals' || config.url === hospitalUrl) return [hospital]
    if (config.method === 'post') {
      if (conflict) rejected(config, 409)
      slots = [slot]
    }
    return slots
  })
  view(<DoctorScheduling accountId={8} />)
  fireEvent.change(await screen.findByLabelText('Hospital for slot'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('Starts at'), { target: { value: start } })
  fireEvent.change(screen.getByLabelText('Ends at'), { target: { value: end } })
  fireEvent.click(screen.getByRole('button', { name: 'Add availability' }))
  await screen.findByText(/overlaps an existing slot/)
  expect((screen.getByLabelText('Starts at') as HTMLInputElement).value).toBe(start)
  expect(adapter.mock.calls.filter(([config]) => config.method === 'post')).toHaveLength(1)
  conflict = false
  fireEvent.click(screen.getByRole('button', { name: 'Add availability' }))
  await screen.findByRole('button', { name: 'Remove slot' })
  expect(adapter).toHaveBeenCalledWith(expect.objectContaining({
    url: availableUrl, method: 'post', data: JSON.stringify({ hospitalId: 1, startTime: start, endTime: end }),
  }))
})

it('refreshes stale availability when Spring rejects removal of a booked slot', async () => {
  let booked = false
  const adapter = respond(config => {
    if (config.method === 'delete') {
      booked = true
      rejected(config, 409)
    }
    if (config.url === availableUrl) return booked ? [] : [slot]
    return []
  })
  view(<DoctorScheduling accountId={8} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Remove slot' }))
  expect(adapter.mock.calls.some(([config]) => config.method === 'delete')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Confirm slot removal' }))
  await screen.findByText('No available slots')
  await screen.findByText(/may have been booked/)
})

it('filters appointments, hides private details, and sends existing notes with a confirmed status change', async () => {
  let status = 'PENDING'
  const adapter = respond(config => {
    if (config.method === 'patch') status = 'CONFIRMED'
    return [{ ...pending, status }]
  })
  const { client } = view(<DoctorAppointments accountId={8} />)
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  await screen.findByText('Synthetic patient')
  expect(screen.queryByText(/Existing note|Private reason/)).toBeNull()
  expect(client.getQueryData(managedAppointments(8).queryKey)?.[0]).not.toHaveProperty('userId')
  fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'COMPLETED' } })
  expect(screen.getByText('No matching appointments')).toBeDefined()
  fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'PENDING' } })
  fireEvent.click(screen.getByRole('button', { name: 'Confirm appointment' }))
  expect(adapter.mock.calls.some(([config]) => config.method === 'patch')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Confirm status change' }))
  await screen.findByText('Appointment marked confirmed.')
  expect(adapter).toHaveBeenCalledWith(expect.objectContaining({
    url: '/appointments/9/status', method: 'patch', data: '{"status":"CONFIRMED","notes":"Existing note"}',
  }))
  expect(invalidate).toHaveBeenCalledWith({ queryKey: doctorAvailability(8).queryKey })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['doctor', 8, 'appointment-stats'] })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['doctor', 8, 'appointments'] })
})

it('offers only valid actions and keeps a Spring transition conflict visible', async () => {
  const adapter = respond(config => {
    if (config.method === 'patch') rejected(config, 409)
    return [
      { ...pending, status: 'CONFIRMED', userName: 'Future patient' },
      { ...pending, id: 11, status: 'CONFIRMED', userName: 'Started appointment', scheduledAt: '2025-01-01T10:00' },
      { ...pending, id: 12, status: 'NO_SHOW', userName: 'Closed appointment' },
    ]
  })
  view(<DoctorAppointments accountId={8} />)
  const future = (await screen.findByText('Future patient')).closest('li')!
  expect(within(future).queryByRole('button', { name: 'Mark completed' })).toBeNull()
  const closed = screen.getByText('Closed appointment').closest('li')!
  expect(within(closed).queryByRole('button')).toBeNull()
  const started = screen.getByText('Started appointment').closest('li')!
  fireEvent.click(within(started).getByRole('button', { name: 'Mark completed' }))
  fireEvent.click(within(started).getByRole('button', { name: 'Confirm status change' }))
  await screen.findByText(/status change is no longer allowed/)
  expect(adapter.mock.calls.filter(([config]) => config.method === 'patch')).toHaveLength(1)
})

it('does not load scheduling data on a patient visit to a doctor scheduling route', async () => {
  sessionStorage.setItem('mindful-session', 'synthetic-token')
  const adapter = respond(() => ({ id: 1, username: 'Synthetic patient', role: 'USER' }))
  view(<MemoryRouter initialEntries={['/doctor/scheduling']}><AuthProvider><Routes>
    <Route path="/doctor/scheduling" element={<AccountLanding role="DOCTOR" scheduling="availability" />} />
    <Route path="/patient" element={<h1>Patient workspace</h1>} />
  </Routes></AuthProvider></MemoryRouter>)
  await screen.findByRole('heading', { name: 'Patient workspace' })
  expect(adapter.mock.calls.map(([config]) => config.url)).toEqual(['/users/me'])
})
