import axios, { type InternalAxiosRequestConfig } from 'axios'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8080/api',
  timeout: 10000,
  allowAbsoluteUrls: false,
})

export function bindApiSession(getToken: () => string | null, getRevision: () => number, onUnauthorized: () => void) {
  const revisions = new WeakMap<InternalAxiosRequestConfig, number>()
  const request = apiClient.interceptors.request.use((config) => {
    if (config.headers.get('Authorization') === false) return config
    if (config.url === '/auth/login' || config.url === '/auth/register') return config
    const token = getToken()
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
      revisions.set(config, getRevision())
    }
    return config
  }, undefined, { synchronous: true })

  const response = apiClient.interceptors.response.use(undefined, (error: unknown) => {
    const token = getToken()
    if (token && axios.isAxiosError(error) && error.response?.status === 401 &&
        error.config && revisions.get(error.config) === getRevision()) {
      onUnauthorized()
    }
    return Promise.reject(error)
  })

  return () => {
    apiClient.interceptors.request.eject(request)
    apiClient.interceptors.response.eject(response)
  }
}
