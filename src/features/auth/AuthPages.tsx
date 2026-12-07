import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { SessionCheck } from './SessionCheck'
import { landingFor, loginSchema, registrationSchema, useAuth, type Credentials, type Registration } from './auth'

const inputClass = 'mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 py-2'

function FormField({ name, label, error, children }: {
  name: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label className="text-sm font-semibold" htmlFor={name}>{label}</label>
      {children}
      {error && <p id={`${name}-error`} className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  )
}

function AuthPanel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="mx-auto grid max-w-3xl overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[2fr_3fr]">
      <header className="space-y-3 bg-accent p-6 text-accent-foreground sm:p-8">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-sm leading-relaxed">{description}</p>
      </header>
      <div className="p-6 sm:p-8">{children}</div>
    </section>
  )
}

export function LoginPage() {
  const { account, status, expired, signIn } = useAuth()
  const navigate = useNavigate()
  const [failure, setFailure] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Credentials>({
    resolver: zodResolver(loginSchema),
  })

  if (status !== 'ready') return <SessionCheck />
  if (account) return <Navigate to={landingFor(account.role)} replace />

  async function submit(values: Credentials) {
    setFailure('')
    try {
      const account = await signIn(values)
      navigate(landingFor(account.role), { replace: true })
    } catch (error) {
      setFailure(axios.isAxiosError(error) && error.response?.status === 401
        ? 'Unable to sign in. Check your email and password. New doctor accounts must be approved before signing in.'
        : 'Sign-in is unavailable right now. Please try again.')
    }
  }

  return (
    <AuthPanel title="Welcome back" description="Sign in to reconnect with your Mindful community.">
      <form noValidate onSubmit={handleSubmit(submit)} className="space-y-4">
        {expired && !failure && <p role="status" className="text-sm">Your session ended. Sign in again to continue.</p>}
        {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
        <FormField name="email" label="Email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="username" className={inputClass} aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
        </FormField>
        <FormField name="password" label="Password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" className={inputClass} aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined} {...register('password')} />
        </FormField>
        <button className={buttonVariants()} disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
        <p className="text-sm text-muted-foreground">
          New to Mindful? <Link className="font-semibold text-primary underline" to="/register">Create an account</Link>
        </p>
      </form>
    </AuthPanel>
  )
}

export function RegistrationPage() {
  const { account, status } = useAuth()
  const [registered, setRegistered] = useState<Registration['role']>()
  const [failure, setFailure] = useState('')
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Registration>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { role: 'USER' },
  })

  if (status !== 'ready') return <SessionCheck />
  if (account) return <Navigate to={landingFor(account.role)} replace />

  async function submit(values: Registration) {
    setFailure('')
    try {
      await apiClient.post('/auth/register', values)
      reset()
      setRegistered(values.role)
    } catch (error) {
      setFailure(axios.isAxiosError(error) && error.response?.status === 409
        ? 'An account already uses this email address.'
        : 'Could not create your account. Please try again.')
    }
  }

  return (
    <AuthPanel title="Join Mindful" description="Create an account to take part in a supportive wellbeing community.">
      {registered ? (
        <div className="space-y-4">
          <p role="status">{registered === 'DOCTOR'
            ? 'Your doctor account is awaiting approval. You can sign in once it is approved.'
            : 'Your patient account is ready. You can now sign in.'}</p>
          <Link className={buttonVariants()} to="/login">Go to sign in</Link>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit(submit)} className="space-y-4">
          {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
          <FormField name="username" label="Username" error={errors.username?.message}>
            <input id="username" autoComplete="username" className={inputClass} aria-invalid={!!errors.username}
              aria-describedby={errors.username ? 'username-error' : undefined} {...register('username')} />
          </FormField>
          <FormField name="email" label="Email" error={errors.email?.message}>
            <input id="email" type="email" autoComplete="email" className={inputClass} aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
          </FormField>
          <FormField name="password" label="Password" error={errors.password?.message}>
            <input id="password" type="password" autoComplete="new-password" className={inputClass} aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined} {...register('password')} />
          </FormField>
          <FormField name="role" label="Account type" error={errors.role?.message}>
            <select id="role" className={inputClass} aria-invalid={!!errors.role}
              aria-describedby={errors.role ? 'role-error' : undefined} {...register('role')}>
              <option value="USER">Patient</option>
              <option value="DOCTOR">Doctor</option>
            </select>
          </FormField>
          <button className={buttonVariants()} disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'}</button>
          <p className="text-sm text-muted-foreground">
            Already registered? <Link className="font-semibold text-primary underline" to="/login">Sign in</Link>
          </p>
        </form>
      )}
    </AuthPanel>
  )
}
