// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { ThemeProvider } from '@/app/theme/ThemeProvider'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { apiClient } from '@/shared/api/client'

const admin = { id: 1, username: 'Sample administrator', email: 'admin@example.test', role: 'ADMIN', createdAt: '2026-01-01T00:00:00Z' }
const doctor = { ...admin, id: 2, username: 'Sample doctor', email: 'doctor@example.test', role: 'DOCTOR', status: 'PENDING' }
const patient = { ...admin, id: 3, username: 'Sample patient', email: 'patient@example.test', role: 'USER', status: 'ACTIVE' }
const token = `mock.${btoa(JSON.stringify({ exp: Date.now() / 1000 + 3600 }))}.mock`
const originalAdapter = apiClient.defaults.adapter

function respond(handler: (config: InternalAxiosRequestConfig) => unknown) {
  const request = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    status: 200, statusText: 'OK', headers: {}, config, data: await handler(config),
  }))
  apiClient.defaults.adapter = request
  return request
}

function open(path: string, restore = true) {
  if (restore) sessionStorage.setItem('mindful-session', token)
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={queries}>
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider><AuthProvider><App /></AuthProvider></ThemeProvider>
    </MemoryRouter>
  </QueryClientProvider>)
  return queries
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  apiClient.defaults.adapter = originalAdapter
})

it('signs in through the shared form, shows real dashboard counts, and clears admin data on logout', async () => {
  respond(({ url }) => {
    if (url === '/auth/login') return { token, user: admin }
    if (url === '/admin/accounts') return [doctor, patient]
    if (url === '/communities') return [{ id: 12, name: 'Synthetic community' }]
    throw new Error('Unexpected request')
  })
  const queries = open('/login', false)
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: admin.email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'synthetic-test-password' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: 'Administrator workspace' })
  const doctors = await screen.findByText('Registered doctors')
  expect(doctors.nextElementSibling?.textContent).toBe('1')
  expect(sessionStorage.getItem('mindful-session')).toBe(token)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(sessionStorage.getItem('mindful-session')).toBeNull()
  expect(queries.getQueriesData({ queryKey: ['admin'] })).toEqual([])
})

it('restores an admin deep link and filters directory records without caching clinical fields', async () => {
  const request = respond(({ url }) => url === '/users/me' ? admin : [{ ...doctor, mentalState: 'synthetic' }, patient])
  const queries = open('/admin/accounts')
  await screen.findByText(doctor.username)
  expect(request.mock.calls.some(([config]) => config.url === '/admin/accounts' && config.headers.get('Authorization') === `Bearer ${token}`)).toBe(true)
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'PENDING' } })
  expect(screen.queryByText(patient.username)).toBeNull()
  fireEvent.change(screen.getByLabelText('Search accounts'), { target: { value: 'nobody' } })
  await screen.findByText('No matching accounts')
  expect(queries.getQueryData(['admin', admin.id, 'accounts'])).toEqual([doctor, patient])
})

it.each([patient, { ...doctor, status: 'ACTIVE' }])('blocks a $role account before admin queries run', async account => {
  const request = respond(({ url }) => url === '/users/me' ? account : [])
  open('/admin/approvals')
  await screen.findByRole('heading', { name: account.role === 'DOCTOR' ? 'Doctor workspace' : 'Joined communities' })
  expect(screen.queryByRole('heading', { name: 'Doctor approvals' })).toBeNull()
  expect(request.mock.calls.some(([config]) => config.url?.startsWith('/admin/'))).toBe(false)
})

it('requires confirmation, submits approval once, and refreshes the pending list', async () => {
  let pending = true
  const request = respond(({ url }) => {
    if (url === '/users/me') return admin
    if (url === '/admin/pending-doctors') return pending ? [doctor] : []
    if (url === '/admin/approve-doctor/2') { pending = false; return { ...doctor, status: 'ACTIVE' } }
    throw new Error('Unexpected request')
  })
  open('/admin/approvals')
  fireEvent.click(await screen.findByRole('button', { name: 'Approve Sample doctor' }))
  const dialog = await screen.findByRole('dialog', { name: 'Approve doctor account?' })
  expect(request.mock.calls.some(([config]) => config.method === 'post')).toBe(false)
  const confirm = within(dialog).getByRole('button', { name: 'Confirm approve' })
  fireEvent.click(confirm)
  fireEvent.click(confirm)
  await screen.findByText('No pending doctor requests')
  expect(request.mock.calls.filter(([config]) => config.method === 'post')).toHaveLength(1)
  await screen.findByText('Sample doctor was approved.')
})

it('refreshes a stale request after a conflicting decision', async () => {
  let pending = true
  respond(config => {
    if (config.url === '/users/me') return admin
    if (config.url === '/admin/pending-doctors') return pending ? [doctor] : []
    pending = false
    throw new AxiosError('Conflict', undefined, config, undefined, { status: 409, statusText: 'Conflict', data: {}, headers: {}, config })
  })
  open('/admin/approvals')
  fireEvent.click(await screen.findByRole('button', { name: 'Reject Sample doctor' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm reject' }))
  await screen.findByText('This request is no longer pending. The approval queue has been refreshed.')
  await screen.findByText('No pending doctor requests')
})

it('creates and edits real hospital records through the directory and refreshes catalog queries', async () => {
  const hospitals: { id: number; name: string; address: string }[] = []
  const request = respond(config => {
    if (config.url === '/users/me') return admin
    if (config.method === 'post') {
      const hospital = { id: 12, ...JSON.parse(config.data) }
      hospitals.push(hospital)
      return hospital
    }
    if (config.method === 'put') {
      hospitals[0] = { ...hospitals[0], ...JSON.parse(config.data) }
      return hospitals[0]
    }
    return hospitals.slice()
  })
  const client = open('/admin/hospitals')
  await screen.findByText('No hospitals in the directory')
  client.setQueryData(['doctor', 2, 'hospital-catalog'], [])
  fireEvent.change(screen.getByLabelText('Hospital name (required)'), { target: { value: 'Synthetic clinic' } })
  fireEvent.change(screen.getByLabelText('Address (required)'), { target: { value: 'Synthetic address' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add hospital' }))
  await screen.findByText('Hospital added.')
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Synthetic clinic' }))
  fireEvent.change(screen.getByLabelText('Hospital name (required)'), { target: { value: 'Updated clinic' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByRole('heading', { name: 'Updated clinic' })
  expect(client.getQueryState(['doctor', 2, 'hospital-catalog'])?.isInvalidated).toBe(true)
  expect(request.mock.calls.map(([config]) => [config.method, config.url])).toContainEqual(['put', '/hospitals/12'])
  fireEvent.change(screen.getByLabelText('Search hospitals'), { target: { value: 'not present' } })
  await screen.findByText('No matching hospitals')
})

it('shows an error for an unavailable hospital directory and recovers with a real empty response', async () => {
  let available = false
  respond(config => {
    if (config.url === '/users/me') return admin
    if (available) return []
    throw new AxiosError('Synthetic failure', undefined, config, undefined, { status: 503, statusText: 'Unavailable', data: {}, headers: {}, config })
  })
  open('/admin/hospitals')
  await screen.findByText('Could not load hospitals')
  expect(screen.queryByText('No hospitals in the directory')).toBeNull()
  available = true
  fireEvent.click(screen.getByRole('button', { name: 'Retry hospitals' }))
  await screen.findByText('No hospitals in the directory')
})

it('shows no fabricated dashboard counts when backend queries fail', async () => {
  respond(config => {
    if (config.url === '/users/me') return admin
    throw new AxiosError('Synthetic failure', undefined, config, undefined, { status: 503, statusText: 'Unavailable', data: {}, headers: {}, config })
  })
  open('/admin')
  await screen.findByText('Could not load account totals')
  await screen.findByText('Could not load community totals')
  expect(screen.queryByText('Registered doctors')).toBeNull()
  expect(screen.queryByText('Communities', { selector: 'dt' })).toBeNull()
})

it.each(['/preview', '/preview/dashboard', '/preview/community', '/preview/professional'])('retires the public preview route %s', async path => {
  open(path, false)
  await screen.findByRole('heading', { name: 'Page not found' })
  expect(document.querySelector('a[href^="/preview"]')).toBeNull()
})
