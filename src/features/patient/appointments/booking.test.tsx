// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AccountLanding } from '@/features/auth/AccountLanding'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'
import { AppointmentHistory } from './AppointmentHistory'
import { BookingPage } from './BookingPage'
import { bookingSlots } from './booking-api'

const previousAdapter = apiClient.defaults.adapter
const doctors = [
  { id: 8, user: { username: 'Synthetic clinician A' }, specialty: 'Counseling', badgeTier: 'NOVICE' },
  { id: 9, user: { username: 'Synthetic clinician B' }, specialty: 'Psychology' },
]
const hospitals = [{ id: 3, name: 'Synthetic clinic' }, { id: 4, name: 'Other clinic' }]
const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
const slot = { id: 12, doctorId: 8, hospital: hospitals[0], startTime: `${day}T10:00`, endTime: `${day}T11:00`, isAvailable: true }
const pending = { id: 20, doctorName: doctors[0].user.username, hospital: hospitals[0], scheduledAt: slot.startTime, status: 'PENDING' }
const history = '/patient/appointments'

function respond(handler: (config: InternalAxiosRequestConfig) => unknown) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config, headers: {}, status: 200, statusText: 'OK', data: await handler(config),
  }))
  apiClient.defaults.adapter = adapter
  return adapter
}

function directory(config: InternalAxiosRequestConfig) {
  if (config.url === '/doctors/available') return doctors
  if (config.url?.endsWith('/hospitals')) return hospitals
  if (config.url?.includes('doctorId=8&hospitalId=3')) return [slot]
  return []
}

function open(path = history + '/book', accountId = 1) {
  const client = new QueryClient()
  const rendered = render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path={history} element={<AppointmentHistory accountId={accountId} />} />
      <Route path={history + '/book'} element={<BookingPage accountId={accountId} />} />
    </Routes>
  </MemoryRouter></QueryClientProvider>)
  return { client, ...rendered }
}

async function chooseSlot() {
  fireEvent.click(await screen.findByRole('button', { name: /Synthetic clinician A/ }))
  fireEvent.change(await screen.findByLabelText('Hospital'), { target: { value: '3' } })
  fireEvent.click(await screen.findByRole('radio'))
}

afterEach(() => {
  cleanup()
  apiClient.defaults.adapter = previousAdapter
  sessionStorage.clear()
})

it('filters doctors by name and specialty and clears stale dependent selections', async () => {
  respond(directory)
  open()
  fireEvent.change(await screen.findByLabelText('Search doctors'), { target: { value: 'CLINICIAN A' } })
  fireEvent.change(screen.getByLabelText('Specialty'), { target: { value: 'Psychology' } })
  expect(screen.getByText('No matching doctors')).toBeDefined()
  fireEvent.change(screen.getByLabelText('Specialty'), { target: { value: '' } })
  await chooseSlot()
  fireEvent.change(screen.getByLabelText('Hospital'), { target: { value: '4' } })
  await screen.findByText('No available times')
  expect((screen.getByRole('button', { name: 'Review booking' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.change(screen.getByLabelText('Search doctors'), { target: { value: '' } })
  fireEvent.click(screen.getByRole('button', { name: /Synthetic clinician B/ }))
  expect((await screen.findByLabelText('Hospital') as HTMLSelectElement).value).toBe('')
})

it('reviews the selected slot, submits server IDs, and displays Pending from Spring', async () => {
  let saved = false
  const request = respond(config => {
    if (config.method === 'post') { saved = true; return pending }
    if (config.url === '/appointments/mine') return saved ? [pending] : []
    return directory(config)
  })
  const { client } = open()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  await chooseSlot()
  fireEvent.change(screen.getByLabelText('Reason for visit (optional)'), { target: { value: 'Synthetic reason' } })
  fireEvent.click(screen.getByRole('button', { name: 'Review booking' }))
  const review = screen.getByRole('form', { name: 'Booking review' })
  expect(within(review).getByText(hospitals[0].name)).toBeDefined()
  expect(request.mock.calls.some(([config]) => config.method === 'post')).toBe(false)
  fireEvent.click(within(review).getByRole('button', { name: 'Submit booking' }))
  await screen.findByRole('heading', { name: 'My appointments' })
  expect(screen.getByText(/Pending appointments require doctor confirmation/)).toBeDefined()
  await screen.findByRole('heading', { name: doctors[0].user.username })
  const posted = request.mock.calls.find(([config]) => config.method === 'post')?.[0]
  expect(posted?.url).toBe('/appointments')
  expect(JSON.parse(posted?.data)).toEqual({ doctorId: 8, hospitalId: 3, availabilitySlotId: 12, reason: 'Synthetic reason' })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['patient', 1, 'appointments'] })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: bookingSlots(1, 8, 3).queryKey })
})

it('refreshes a booked slot, clears selection, and keeps the reason without retrying the write', async () => {
  let booked = false
  const request = respond(config => {
    if (config.method === 'post') {
      booked = true
      throw new AxiosError('Synthetic conflict', undefined, config, undefined, {
        config, data: {}, headers: {}, status: 409, statusText: '',
      })
    }
    if (booked && config.url?.includes('/availability?')) return []
    return directory(config)
  })
  open()
  await chooseSlot()
  fireEvent.change(screen.getByLabelText('Reason for visit (optional)'), { target: { value: 'Keep this draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Review booking' }))
  fireEvent.click(screen.getByRole('button', { name: 'Submit booking' }))
  await screen.findByText(/Your reason draft was kept/)
  await screen.findByText('No available times')
  expect((screen.getByLabelText('Reason for visit (optional)') as HTMLTextAreaElement).value).toBe('Keep this draft')
  expect(screen.queryByRole('form', { name: 'Booking review' })).toBeNull()
  expect(request.mock.calls.filter(([config]) => config.method === 'post')).toHaveLength(1)
})

it('shows doctor cancellation in history without offering patient cancellation', async () => {
  respond(() => [pending, { ...pending, id: 21, status: 'CANCELLED' }])
  open(history)
  fireEvent.change(await screen.findByLabelText('Filter by status'), { target: { value: 'CANCELLED' } })
  expect(screen.getByText('Cancelled', { selector: 'li span' })).toBeDefined()
  expect(screen.queryByText('Pending', { selector: 'li span' })).toBeNull()
  expect(screen.queryByRole('button', { name: /cancel appointment/i })).toBeNull()
})

it('cancels an old availability read when the hospital changes and scopes cached slots by account', async () => {
  const request = respond(config => config.url?.includes('hospitalId=3') ? new Promise(() => {}) : directory(config))
  const { client } = open()
  fireEvent.click(await screen.findByRole('button', { name: /Synthetic clinician A/ }))
  fireEvent.change(await screen.findByLabelText('Hospital'), { target: { value: '3' } })
  await waitFor(() => expect(request.mock.calls.some(([config]) => config.url?.includes('hospitalId=3'))).toBe(true))
  fireEvent.change(screen.getByLabelText('Hospital'), { target: { value: '4' } })
  expect(request.mock.calls.find(([config]) => config.url?.includes('hospitalId=3'))?.[0].signal?.aborted).toBe(true)
  await screen.findByText('No available times')
  expect(client.getQueryData(bookingSlots(1, 8, 4).queryKey)).toEqual([])
  expect(client.getQueryData(bookingSlots(2, 8, 4).queryKey)).toBeUndefined()
})

it('redirects a doctor away from booking before reading patient scheduling data', async () => {
  const request = respond(() => ({ id: 8, role: 'DOCTOR', username: 'Synthetic doctor' }))
  sessionStorage.setItem('mindful-session', 'synthetic-token')
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[history + '/book']}>
    <AuthProvider><Routes>
      <Route path={history + '/book'} element={<AccountLanding role="USER" patientAppointments="booking" />} />
      <Route path="/doctor" element={<h1>Doctor workspace</h1>} />
    </Routes></AuthProvider>
  </MemoryRouter></QueryClientProvider>)
  await screen.findByRole('heading', { name: 'Doctor workspace' })
  expect(request.mock.calls.map(([config]) => config.url)).toEqual(['/users/me'])
})

it('offers available doctors with no supplied specialty without creating a specialty filter', async () => {
  respond(config => config.url === '/doctors/available'
    ? [{ ...doctors[0], specialty: null }] : directory(config))
  open()
  await screen.findByRole('button', { name: /Synthetic clinician A/ })
  expect(within(screen.getByLabelText('Specialty')).getAllByRole('option')).toHaveLength(1)
  await chooseSlot()
  expect((screen.getByRole('button', { name: 'Review booking' }) as HTMLButtonElement).disabled).toBe(false)
})
