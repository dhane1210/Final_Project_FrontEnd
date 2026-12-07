import { lazy, Suspense } from 'react'
import { Navigate } from 'react-router-dom'
import { CommunityLayout } from '@/app/layouts/CommunityLayout'
import { ProfessionalLayout } from '@/app/layouts/ProfessionalLayout'
import { AssessmentAvailability } from '@/features/patient/AssessmentAvailability'
import { StateMessage } from '@/shared/ui/StateMessage'
import { buttonVariants } from '@/shared/ui/button-variants'
import { SessionCheck } from './SessionCheck'
import { landingFor, useAuth } from './auth'

const PatientDashboard = lazy(() => import('@/features/patient/PatientDashboard').then(({ PatientDashboard }) => ({ default: PatientDashboard })))
const PatientProfile = lazy(() => import('@/features/patient/PatientProfile').then(({ PatientProfile }) => ({ default: PatientProfile })))

const CommunityDirectory = lazy(() => import('@/features/community/CommunityDirectory').then(({ CommunityDirectory }) => ({ default: CommunityDirectory })))
const CommunityDetail = lazy(() => import('@/features/community/CommunityDetail').then(({ CommunityDetail }) => ({ default: CommunityDetail })))

const CommunityBlogs = lazy(() => import('@/features/community/blogs/CommunityBlogs').then(({ CommunityBlogs }) => ({ default: CommunityBlogs })))
const CommunityChat = lazy(() => import('@/features/community/chat/CommunityChat').then(({ CommunityChat }) => ({ default: CommunityChat })))

const CommunityMeetings = lazy(() => import('@/features/community/meetings/CommunityMeetings').then(({ CommunityMeetings }) => ({ default: CommunityMeetings })))

const DoctorDashboard = lazy(() => import('@/features/doctor/DoctorDashboard').then(({ DoctorDashboard }) => ({ default: DoctorDashboard })))
const DoctorProfile = lazy(() => import('@/features/doctor/DoctorProfile').then(({ DoctorProfile }) => ({ default: DoctorProfile })))

const ManagedDirectory = lazy(() => import('@/features/doctor/communities/ManagedDirectory').then(({ ManagedDirectory }) => ({ default: ManagedDirectory })))
const ManagedCommunity = lazy(() => import('@/features/doctor/communities/ManagedCommunity').then(({ ManagedCommunity }) => ({ default: ManagedCommunity })))

const DoctorScheduling = lazy(() => import('@/features/doctor/scheduling/DoctorScheduling').then(({ DoctorScheduling }) => ({ default: DoctorScheduling })))
const DoctorAppointments = lazy(() => import('@/features/doctor/scheduling/DoctorAppointments').then(({ DoctorAppointments }) => ({ default: DoctorAppointments })))

const BookingPage = lazy(() => import('@/features/patient/appointments/BookingPage').then(({ BookingPage }) => ({ default: BookingPage })))
const AppointmentHistory = lazy(() => import('@/features/patient/appointments/AppointmentHistory').then(({ AppointmentHistory }) => ({ default: AppointmentHistory })))

export function AccountLanding({ role, profile = false, community, scheduling, patientAppointments, assessments = false }: { role: 'USER' | 'DOCTOR'; profile?: boolean; community?: 'directory' | 'detail' | 'blogs' | 'chat' | 'meetings'; scheduling?: 'availability' | 'appointments'; patientAppointments?: 'history' | 'booking'; assessments?: boolean }) {
  const { account, status, signOut } = useAuth()
  if (status !== 'ready') return <SessionCheck />
  if (!account) return <Navigate to="/login" replace />
  if (account.role !== role) return <Navigate to={landingFor(account.role)} replace />

  const items = [{ label: 'Overview', to: landingFor(role) }]
  items.push({ label: 'Communities', to: role === 'DOCTOR' ? '/doctor/communities' : '/patient/communities' })
  if (role === 'DOCTOR') items.push({ label: 'Scheduling', to: '/doctor/scheduling' }, { label: 'Appointments', to: '/doctor/appointments' })
  else items.push(
    { label: 'Appointments', to: '/patient/appointments' },
    { label: 'Wellbeing assessments', to: '/patient/assessments' },
  )
  items.push({ label: 'Profile', to: role === 'DOCTOR' ? '/doctor/profile' : '/patient/profile' })

  const logoutButton = <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={signOut}>Sign out</button>
  const doctorHeading = scheduling === 'availability' ? 'Scheduling' : scheduling === 'appointments' ? 'Appointments'
    : community ? 'Manage communities' : profile ? 'Doctor profile' : 'Doctor workspace'
  return role === 'DOCTOR' ? (
    <ProfessionalLayout heading={doctorHeading} items={items}>
      <Suspense fallback={<StateMessage state="loading" title="Loading workspace" description="Preparing your professional view." />}>
        {scheduling === 'availability' ? <DoctorScheduling key={account.id} accountId={account.id} />
          : scheduling === 'appointments' ? <DoctorAppointments key={account.id} accountId={account.id} />
          : community === 'directory' ? <ManagedDirectory key={account.id} accountId={account.id} />
          : community === 'chat' ? <CommunityChat key={account.id} accountId={account.id} workspace="doctor" />
          : community === 'meetings' ? <CommunityMeetings key={account.id} accountId={account.id} workspace="doctor" />
          : community ? <ManagedCommunity key={account.id} accountId={account.id} blogs={community === 'blogs'} />
          : profile ? <DoctorProfile key={account.id} accountId={account.id} />
          : <DoctorDashboard key={account.id} account={account} />}
      </Suspense>
      {logoutButton}
    </ProfessionalLayout>
  ) : (
    <CommunityLayout items={items}>
      <Suspense fallback={<StateMessage state="loading" title="Loading workspace" description="Preparing your patient view." />}>
        {assessments ? <AssessmentAvailability />
          : patientAppointments === 'booking' ? <BookingPage key={account.id} accountId={account.id} />
          : patientAppointments ? <AppointmentHistory key={account.id} accountId={account.id} />
          : community === 'directory' ? <CommunityDirectory key={account.id} accountId={account.id} />
          : community === 'detail' ? <CommunityDetail key={account.id} accountId={account.id} />
          : community === 'blogs' ? <CommunityBlogs key={account.id} accountId={account.id} />
          : community === 'chat' ? <CommunityChat key={account.id} accountId={account.id} workspace="patient" />
          : community === 'meetings' ? <CommunityMeetings key={account.id} accountId={account.id} workspace="patient" />
          : profile ? <PatientProfile accountId={account.id} />
          : <PatientDashboard account={account} />}
      </Suspense>
      {logoutButton}
    </CommunityLayout>
  )
}
