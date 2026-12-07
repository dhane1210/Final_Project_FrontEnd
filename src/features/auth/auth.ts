import { createContext, useContext } from 'react'
import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})
export const registrationSchema = loginSchema.extend({
  username: z.string().trim().min(1, 'Enter your username.'),
  role: z.enum(['USER', 'DOCTOR']),
})
export type Credentials = z.infer<typeof loginSchema>
export type Registration = z.infer<typeof registrationSchema>

export const accountSchema = z.object({
  id: z.number(),
  username: z.string(),
  role: z.enum(['USER', 'DOCTOR', 'ADMIN']),
})
export type Account = z.infer<typeof accountSchema>
export const loginResponseSchema = z.object({ token: z.string().min(1), user: accountSchema })

export function landingFor(role: Account['role']) {
  return role === 'ADMIN' ? '/unsupported-account' : role === 'DOCTOR' ? '/doctor' : '/patient'
}

export const AuthContext = createContext<{
  account: Account | null
  sessionToken: string | null
  status: 'checking' | 'offline' | 'ready'
  expired: boolean
  signIn: (credentials: Credentials) => Promise<Account>
  signOut: () => void
  retry: () => void
} | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('AuthProvider is required')
  return context
}
