// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/client'
import { AccountLanding } from './AccountLanding'
import { AuthProvider } from './AuthProvider'
import { LoginPage, RegistrationPage } from './AuthPages'

const patient = { id: 1, username: 'Sample patient', role: 'USER' }
const doctor = { id: 2, username: 'Sample doctor', role: 'DOCTOR' }
const storageKey = 'mindful-session'
const originalAdapter = apiClient.defaults.adapter

function fakeToken(seconds = 3600) {
  return `mock.${btoa(JSON.stringify({ exp: Date.now() / 1000 + seconds }))}.mock`
}

function reject(config: InternalAxiosRequestConfig, status: number) {
  throw new AxiosError('Test request rejected', undefined, config, undefined, {
    data: {}, status, statusText: '', headers: {}, config,
  })
}

function respond(handler: (config: InternalAxiosRequestConfig) => unknown) {
  apiClient.defaults.adapter = vi.fn(async (config) => ({
    status: 200, statusText: 'OK', headers: {}, config, data: await handler(config),
  }))
}

function open(path: string) {
  const queries = new QueryClient()
  render(
    <QueryClientProvider client={queries}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegistrationPage />} />
            <Route path="/patient" element={<AccountLanding role="USER" />} />
            <Route path="/doctor" element={<AccountLanding role="DOCTOR" />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return queries
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sample@example.test' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'synthetic-password' } })
}

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  apiClient.defaults.adapter = originalAdapter
})

it('guards protected routes and validates empty sign-in fields', async () => {
  const request = vi.fn()
  respond(request)
  open('/doctor')
  fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }))
  await screen.findByText('Enter a valid email address.')
  await screen.findByText('Enter your password.')
  expect(request).not.toHaveBeenCalled()
})

it.each([
  ['USER', /patient account is ready/],
  ['DOCTOR', /awaiting approval/],
])('registers %s and shows role-specific feedback without creating a session', async (role, feedback) => {
  const request = vi.fn(() => (role === 'USER' ? patient : doctor))
  respond(request)
  open('/register')
  fillCredentials()
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'Sample' } })
  fireEvent.change(screen.getByLabelText('Account type'), { target: { value: role } })
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
  await screen.findByText(feedback)
  expect(request).toHaveBeenCalledWith(expect.objectContaining({
    url: '/auth/register',
    data: expect.stringContaining(`"role":"${role}"`),
  }))
  expect(sessionStorage.getItem(storageKey)).toBeNull()
})

it('reports a generic login rejection without treating it as expiry', async () => {
  respond((config) => reject(config, 401))
  open('/login')
  fillCredentials()
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Unable to sign in')
  expect(screen.queryByText(/Your session ended/)).toBeNull()
})

it('clears cached account data on sign-in and logout', async () => {
  respond(() => ({ token: fakeToken(), user: patient }))
  const queries = open('/login')
  queries.setQueryData(['old-account'], 'old')
  fillCredentials()
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: 'Your Mindful community' })
  expect(queries.getQueryData(['old-account'])).toBeUndefined()
  expect(sessionStorage.getItem(storageKey)).not.toBeNull()
  queries.setQueryData(['current-account'], 'current')
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await screen.findByRole('heading', { name: 'Welcome back' })
  expect(queries.getQueryData(['current-account'])).toBeUndefined()
  expect(sessionStorage.getItem(storageKey)).toBeNull()
})

it('validates the stored bearer, retries an outage, and redirects the wrong role', async () => {
  const token = fakeToken()
  sessionStorage.setItem(storageKey, token)
  let unavailable = true
  respond((config) => {
    expect(config.url).toBe('/users/me')
    expect(config.headers.get('Authorization')).toBe(`Bearer ${token}`)
    if (unavailable) reject(config, 503)
    return doctor
  })
  open('/patient')
  expect(screen.queryByText('Your Mindful community')).toBeNull()
  const retry = await screen.findByRole('button', { name: 'Try again' })
  expect(sessionStorage.getItem(storageKey)).toBe(token)
  unavailable = false
  fireEvent.click(retry)
  await screen.findByRole('heading', { name: 'Doctor workspace' })
})

it('clears a restored token rejected by Spring', async () => {
  sessionStorage.setItem(storageKey, fakeToken())
  respond((config) => reject(config, 401))
  open('/patient')
  await screen.findByText(/Your session ended/)
  expect(sessionStorage.getItem(storageKey)).toBeNull()
})

it('preserves sessions on forbidden requests but clears current sessions on 401', async () => {
  sessionStorage.setItem(storageKey, fakeToken())
  respond((config) => {
    if (config.url === '/users/me') return patient
    if (config.url === '/communities/joined' || config.url === '/appointments/mine') return []
    return reject(config, config.url === '/forbidden' ? 403 : 401)
  })
  const queries = open('/patient')
  await screen.findByRole('heading', { name: 'Your Mindful community' })
  queries.setQueryData(['account'], 'private')
  await expect(apiClient.get('/forbidden')).rejects.toBeDefined()
  expect(sessionStorage.getItem(storageKey)).not.toBeNull()
  await expect(apiClient.get('/unauthorized')).rejects.toBeDefined()
  await screen.findByText(/Your session ended/)
  expect(queries.getQueryData(['account'])).toBeUndefined()
})

it('expires an idle session locally', async () => {
  sessionStorage.setItem(storageKey, fakeToken(0.25))
  respond(() => patient)
  open('/patient')
  await waitFor(() => expect(sessionStorage.getItem(storageKey)).toBeNull())
  await screen.findByText(/Your session ended/)
})
