import axios, { type InternalAxiosRequestConfig } from 'axios'

declare module 'axios' {
  interface AxiosRequestConfig {
    verifySessionOnUnauthorized?: boolean
    preserveAuthorization?: boolean
  }
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8080/api',
  timeout: 10000,
  allowAbsoluteUrls: false,
})

export function bindApiSession(getToken: () => string | null, getRevision: () => number, onUnauthorized: () => void) {
  const revisions = new WeakMap<InternalAxiosRequestConfig, number>()
  const request = apiClient.interceptors.request.use((config) => {
    if (config.preserveAuthorization || config.headers.get('Authorization') === false) return config
    if (config.url === '/auth/login' || config.url === '/auth/register') return config
    const token = getToken()
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
      revisions.set(config, getRevision())
    }
    return config
  }, undefined, { synchronous: true })

  const response = apiClient.interceptors.response.use(undefined, async (error: unknown) => {
    const token = getToken()
    if (token && axios.isAxiosError(error) && error.response?.status === 401 &&
        error.config && revisions.get(error.config) === getRevision()) {
      if (error.config.verifySessionOnUnauthorized) {
        // Spring can return 401 from its error dispatch for a rejected write.
        // Let the normal session endpoint decide whether the bearer is still valid.
        await apiClient.get('/users/me').catch(() => undefined)
      } else {
        onUnauthorized()
      }
    }
    throw error
  })

  return () => {
    apiClient.interceptors.request.eject(request)
    apiClient.interceptors.response.eject(response)
  }
}
