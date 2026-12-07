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

const DoctorDashboard = lazy(() => import('@/features/doctor/DoctorDashboard').then(({ DoctorDashboard }) => ({ default: DoctorDashboard })))
const DoctorProfile = lazy(() => import('@/features/doctor/DoctorProfile').then(({ DoctorProfile }) => ({ default: DoctorProfile })))

const ManagedDirectory = lazy(() => import('@/features/doctor/communities/ManagedDirectory').then(({ ManagedDirectory }) => ({ default: ManagedDirectory })))
const ManagedCommunity = lazy(() => import('@/features/doctor/communities/ManagedCommunity').then(({ ManagedCommunity }) => ({ default: ManagedCommunity })))

export function AccountLanding({ role, profile = false, community }: { role: 'USER' | 'DOCTOR'; profile?: boolean; community?: 'directory' | 'detail' | 'blogs' }) {
  const { account, status, signOut } = useAuth()
  if (status !== 'ready') return <SessionCheck />
  if (!account) return <Navigate to="/login" replace />
  if (account.role !== role) return <Navigate to={landingFor(account.role)} replace />

  const items = [{ label: 'Overview', to: landingFor(role) }]
  items.push({ label: 'Communities', to: role === 'DOCTOR' ? '/doctor/communities' : '/patient/communities' })
  items.push({ label: 'Profile', to: role === 'DOCTOR' ? '/doctor/profile' : '/patient/profile' })

  const logoutButton = <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={signOut}>Sign out</button>
  return role === 'DOCTOR' ? (
    <ProfessionalLayout heading={community ? 'Manage communities' : profile ? 'Doctor profile' : 'Doctor workspace'} items={items}>
      <Suspense fallback={<StateMessage state="loading" title="Loading workspace" description="Preparing your professional view." />}>
        {community === 'directory' ? <ManagedDirectory key={account.id} accountId={account.id} />
          : community ? <ManagedCommunity key={account.id} accountId={account.id} blogs={community === 'blogs'} />
          : profile ? <DoctorProfile key={account.id} accountId={account.id} />
          : <DoctorDashboard key={account.id} account={account} />}
      </Suspense>
      {logoutButton}
    </ProfessionalLayout>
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
