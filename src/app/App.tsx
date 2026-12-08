import { lazy, Suspense } from 'react'
import { Link, Outlet, Route, Routes } from 'react-router-dom'
import { Home } from '@/features/home/Home'
import { StateMessage } from '@/shared/ui/StateMessage'
import { buttonVariants } from '@/shared/ui/button-variants'
import { PublicLayout } from './layouts/PublicLayout'

const LoginPage = lazy(() => import('@/features/auth/AuthPages').then(({ LoginPage }) => ({ default: LoginPage })))
const RegistrationPage = lazy(() => import('@/features/auth/AuthPages').then(({ RegistrationPage }) => ({ default: RegistrationPage })))

const AccountLanding = lazy(() => import('@/features/auth/AccountLanding').then(({ AccountLanding }) => ({ default: AccountLanding })))
const AdminWorkspace = lazy(() => import('@/features/admin/AdminWorkspace').then(({ AdminWorkspace }) => ({ default: AdminWorkspace })))
const AdminWorkspacePage = lazy(() => import('@/features/admin/AdminWorkspace').then(({ AdminWorkspacePage }) => ({ default: AdminWorkspacePage })))
const formLoading = <StateMessage state="loading" title="Loading form" description="Preparing your account form." />

const workspaceLoading = <StateMessage state="loading" title="Loading workspace" description="Preparing your workspace." />

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Suspense fallback={formLoading}><LoginPage /></Suspense>} />
        <Route path="register" element={<Suspense fallback={formLoading}><RegistrationPage /></Suspense>} />
        <Route element={<Suspense fallback={workspaceLoading}><Outlet /></Suspense>}>
          <Route path="patient" element={<AccountLanding role="USER" />} />
          <Route path="patient/communities" element={<AccountLanding role="USER" community="directory" />} />
          <Route path="patient/communities/:communityId" element={<AccountLanding role="USER" community="detail" />} />
          <Route path="patient/communities/:communityId/chat" element={<AccountLanding role="USER" community="chat" />} />
          <Route path="patient/communities/:communityId/meetings" element={<AccountLanding role="USER" community="meetings" />} />
          <Route path="patient/communities/:communityId/meetings/:meetingId" element={<AccountLanding role="USER" community="meetings" />} />
          <Route path="patient/communities/:communityId/blogs" element={<AccountLanding role="USER" community="blogs" />} />
          <Route path="patient/communities/:communityId/blogs/:blogId" element={<AccountLanding role="USER" community="blogs" />} />
          <Route path="patient/appointments" element={<AccountLanding role="USER" patientAppointments="history" />} />
          <Route path="patient/appointments/book" element={<AccountLanding role="USER" patientAppointments="booking" />} />
          <Route path="patient/assessments" element={<AccountLanding role="USER" assessments />} />
          <Route path="patient/profile" element={<AccountLanding role="USER" profile />} />
          <Route path="doctor" element={<AccountLanding role="DOCTOR" />} />
          <Route path="doctor/communities" element={<AccountLanding role="DOCTOR" community="directory" />} />
          <Route path="doctor/communities/:communityId" element={<AccountLanding role="DOCTOR" community="detail" />} />
          <Route path="doctor/communities/:communityId/chat" element={<AccountLanding role="DOCTOR" community="chat" />} />
          <Route path="doctor/communities/:communityId/meetings" element={<AccountLanding role="DOCTOR" community="meetings" />} />
          <Route path="doctor/communities/:communityId/meetings/:meetingId" element={<AccountLanding role="DOCTOR" community="meetings" />} />
          <Route path="doctor/communities/:communityId/blogs" element={<AccountLanding role="DOCTOR" community="blogs" />} />
          <Route path="doctor/communities/:communityId/blogs/:blogId" element={<AccountLanding role="DOCTOR" community="blogs" />} />
          <Route path="doctor/scheduling" element={<AccountLanding role="DOCTOR" scheduling="availability" />} />
          <Route path="doctor/appointments" element={<AccountLanding role="DOCTOR" scheduling="appointments" />} />
          <Route path="doctor/profile" element={<AccountLanding role="DOCTOR" profile />} />
          <Route path="admin" element={<AdminWorkspace />}>
            <Route index element={<AdminWorkspacePage page="overview" />} />
            <Route path="approvals" element={<AdminWorkspacePage page="approvals" />} />
            <Route path="accounts" element={<AdminWorkspacePage page="accounts" />} />
            <Route path="hospitals" element={<AdminWorkspacePage page="hospitals" />} />
            <Route path="communities" element={<AdminWorkspacePage page="communities" />} />
            <Route path="profile" element={<AdminWorkspacePage page="profile" />} />
          </Route>
        </Route>
        <Route path="*" element={
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Page not found</h1>
            <Link to="/" className={buttonVariants()}>Back to home</Link>
          </div>
        } />
      </Route>
    </Routes>
  )
}
