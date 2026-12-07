import { Navigate } from 'react-router-dom'
import { CommunityLayout } from '@/app/layouts/CommunityLayout'
import { ProfessionalLayout } from '@/app/layouts/ProfessionalLayout'
import { buttonVariants } from '@/shared/ui/button-variants'
import { SessionCheck } from './SessionCheck'
import { landingFor, useAuth } from './auth'

export function AccountLanding({ role }: { role: 'USER' | 'DOCTOR' }) {
  const { account, status, signOut } = useAuth()
  if (status !== 'ready') return <SessionCheck />
  if (!account) return <Navigate to="/login" replace />
  if (account.role !== role) return <Navigate to={landingFor(account.role)} replace />

  const items = [{ label: 'Overview', to: landingFor(role) }]
  const content = (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
      <p className="font-semibold">Welcome, {account.username}.</p>
      <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={signOut}>Sign out</button>
    </section>
  )

  return role === 'DOCTOR' ? (
    <ProfessionalLayout heading="Doctor workspace" items={items}>{content}</ProfessionalLayout>
  ) : (
    <CommunityLayout items={items}>
      <h1 className="text-3xl font-bold">Your Mindful community</h1>
      {content}
    </CommunityLayout>
  )
}
