import { HeartHandshake } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { landingFor, useAuth } from '@/features/auth/auth'
import { ResponsiveNav } from './ResponsiveNav'

const publicItems = [
  { to: '/', label: 'Home' },
  { to: '/preview/community', label: 'Community' },
  { to: '/preview/professional', label: 'Professional' },
]

export function PublicLayout() {
  const { account } = useAuth()
  const items = [...publicItems, account
    ? { to: landingFor(account.role), label: "My workspace" }
    : { to: "/login", label: "Sign in" }]
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:m-4 focus:self-start">
        Skip to content
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-6 md:items-center">
          <Link to="/" className="flex min-h-10 items-center gap-2 font-heading text-lg font-bold">
            <HeartHandshake className="size-5 text-brand" aria-hidden="true" />
            Mindful
          </Link>
          <ThemeSwitcher />
          <div className="w-full md:w-auto">
            <ResponsiveNav label="Main menu" items={items} />
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 md:py-8">
        <Outlet />
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-sm text-muted-foreground">
        Mindful · University portfolio project
      </footer>
    </div>
  )
}
