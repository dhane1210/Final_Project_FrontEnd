import { lazy, Suspense } from 'react'
import { Navigate } from 'react-router-dom'
import { CommunityLayout } from '@/app/layouts/CommunityLayout'
import { ProfessionalLayout } from '@/app/layouts/ProfessionalLayout'
import { StateMessage } from '@/shared/ui/StateMessage'
import { buttonVariants } from '@/shared/ui/button-variants'
import { SessionCheck } from './SessionCheck'
import { landingFor, useAuth } from './auth'

const PatientDashboard = lazy(() => import('@/features/patient/PatientDashboard').then(({ PatientDashboard }) => ({ default: PatientDashboard })))
const PatientProfile = lazy(() => import('@/features/patient/PatientProfile').then(({ PatientProfile }) => ({ default: PatientProfile })))

const CommunityDirectory = lazy(() => import('@/features/community/CommunityDirectory').then(({ CommunityDirectory }) => ({ default: CommunityDirectory })))
const CommunityDetail = lazy(() => import('@/features/community/CommunityDetail').then(({ CommunityDetail }) => ({ default: CommunityDetail })))

const CommunityBlogs = lazy(() => import('@/features/community/blogs/CommunityBlogs').then(({ CommunityBlogs }) => ({ default: CommunityBlogs })))

export function AccountLanding({ role, profile = false, community }: { role: 'USER' | 'DOCTOR'; profile?: boolean; community?: 'directory' | 'detail' | 'blogs' }) {
  const { account, status, signOut } = useAuth()
  if (status !== 'ready') return <SessionCheck />
  if (!account) return <Navigate to="/login" replace />
  if (account.role !== role) return <Navigate to={landingFor(account.role)} replace />

  const items = [{ label: 'Overview', to: landingFor(role) }]
  if (role === 'USER') items.push({ label: 'Communities', to: '/patient/communities' }, { label: 'Profile', to: '/patient/profile' })

  const logoutButton = <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={signOut}>Sign out</button>
  const content = (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
      <p className="font-semibold">Welcome, {account.username}.</p>
      {logoutButton}
    </section>
  )

  return role === 'DOCTOR' ? (
    <ProfessionalLayout heading="Doctor workspace" items={items}>{content}</ProfessionalLayout>
  ) : (
    <CommunityLayout items={items}>
      <Suspense fallback={<StateMessage state="loading" title="Loading workspace" description="Preparing your patient view." />}>
        {community === 'directory' ? <CommunityDirectory key={account.id} accountId={account.id} />
          : community === 'detail' ? <CommunityDetail key={account.id} accountId={account.id} />
          : community === 'blogs' ? <CommunityBlogs key={account.id} accountId={account.id} />
          : profile ? <PatientProfile accountId={account.id} />
          : <PatientDashboard account={account} />}
      </Suspense>
      {logoutButton}
    </CommunityLayout>
  )
}
