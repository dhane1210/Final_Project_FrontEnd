import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, CalendarDays, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Account } from '@/features/auth/auth'
import { displayTime } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { managedCommunityPath } from './communities/managed-api'
import { buttonVariants } from '@/shared/ui/button-variants'
import { badgeLabel, doctorAppointments, doctorAppointmentStats, doctorCommunities, doctorCommunityStats, doctorProfileQuery } from './doctor-api'

function Metrics({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(({ label, value }) => (
        <div key={label} className="rounded-xl border border-border bg-card p-4">
          <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-1 font-heading text-2xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function DoctorDashboard({ account }: { account: Account }) {
  const profile = useQuery(doctorProfileQuery(account.id))
  const communityStats = useQuery(doctorCommunityStats(account.id))
  const communities = useQuery(doctorCommunities(account.id))
  const appointmentStats = useQuery(doctorAppointmentStats(account.id))
  const appointments = useQuery(doctorAppointments(account.id))
  const now = Date.now()
  const upcoming = (appointments.data ?? [])
    .filter(item => (item.status === 'PENDING' || item.status === 'CONFIRMED') && Date.parse(item.scheduledAt) >= now)
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))
    .slice(0, 3)

  return (
    <>
      <header className="space-y-3 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold wrap-anywhere">Welcome, {account.username}</h2>
            {profile.data?.specialty && <p className="mt-1 text-sm text-muted-foreground">{profile.data.specialty}</p>}
          </div>
          <Link className={buttonVariants({ variant: 'secondary' })} to="/doctor/profile">View profile</Link>
        </div>
        {profile.isPending && <p role="status" className="text-sm text-muted-foreground">Loading professional details…</p>}
        {profile.isError && <PatientState state="error" title="Professional details" description="Your badge and specialty are unavailable." retry={profile.refetch} />}
        {profile.data?.badgeTier && <p className="inline-flex items-center gap-2 rounded-md bg-secondary px-2.5 py-1.5 text-sm font-semibold text-secondary-foreground">
          <BadgeCheck className="size-4" aria-hidden="true" /> {badgeLabel(profile.data.badgeTier)}
        </p>}
      </header>
      <section aria-labelledby="doctor-community-activity" className="space-y-3">
        <h2 id="doctor-community-activity" className="text-lg font-bold">Community activity</h2>
        {communityStats.isPending ? <PatientState state="loading" title="Community activity" description="Loading community totals." />
          : communityStats.isError ? <PatientState state="error" title="Community activity" description="Could not load community totals." retry={communityStats.refetch} />
          : <Metrics items={[
            { label: 'Managed communities', value: communityStats.data.totalCommunities },
            { label: 'Memberships', value: communityStats.data.totalMembers },
            { label: 'Unique community members', value: communityStats.data.totalPatients },
          ]} />}
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="doctor-schedule" className="min-w-0 space-y-3">
          <h2 id="doctor-schedule" className="flex items-center gap-2 text-lg font-bold">
            <CalendarDays aria-hidden="true" className="size-5 text-primary" /> Upcoming appointments
          </h2>
          {appointments.isPending ? <PatientState state="loading" title="Appointments" description="Checking your schedule." />
            : appointments.isError ? <PatientState state="error" title="Appointments" description="Your schedule could not be loaded." retry={appointments.refetch} />
            : upcoming.length === 0 ? <PatientState state="empty" title="No upcoming appointments" description="Pending and confirmed appointments will appear here." />
            : <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {upcoming.map(visit => <li key={visit.id} className="flex flex-wrap items-start justify-between gap-2 p-4">
                <div className="min-w-0 space-y-1 wrap-anywhere">
                  <time dateTime={visit.scheduledAt} className="block text-sm font-semibold tabular-nums">{displayTime(visit.scheduledAt)}</time>
                  {visit.hospital && <p className="text-sm text-muted-foreground">{visit.hospital.name}</p>}
                </div>
                <span className={visit.status === 'CONFIRMED'
                  ? 'rounded-md bg-accent px-2 py-1 text-xs font-semibold text-accent-foreground'
                  : 'rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground'}>
                  {visit.status === 'CONFIRMED' ? 'Confirmed' : 'Pending'}
                </span>
              </li>)}
            </ul>}
        </section>
        <section aria-labelledby="doctor-communities" className="min-w-0 space-y-3">
          <h2 id="doctor-communities" className="flex items-center gap-2 text-lg font-bold">
            <UsersRound aria-hidden="true" className="size-5 text-primary" /> Managed communities
          </h2>
          {communities.isPending ? <PatientState state="loading" title="Communities" description="Loading the communities you created." />
            : communities.isError ? <PatientState state="error" title="Communities" description="Your communities could not be loaded." retry={communities.refetch} />
            : communities.data.length === 0 ? <PatientState state="empty" title="No managed communities" description="Communities you create will appear here." />
            : <ul className="space-y-2">
              {communities.data.map(community => <li key={community.id} className="space-y-2 rounded-xl border border-border bg-card p-4 wrap-anywhere">
                <h3 className="font-bold"><Link to={managedCommunityPath(community.id)} className="text-primary hover:underline">{community.name}</Link></h3>
                {community.description && <p className="text-sm text-muted-foreground">{community.description}</p>}
                {community.topicTag && <span className="inline-block rounded-md bg-accent px-2 py-1 text-xs font-semibold text-accent-foreground">{community.topicTag}</span>}
              </li>)}
            </ul>}
        </section>
      </div>
      <section aria-labelledby="doctor-appointment-totals" className="space-y-3">
        <h2 id="doctor-appointment-totals" className="text-lg font-bold">Overall appointment counts</h2>
        {appointmentStats.isPending ? <PatientState state="loading" title="Appointment counts" description="Loading appointment totals." />
          : appointmentStats.isError ? <PatientState state="error" title="Appointment counts" description="Appointment totals could not be loaded." retry={appointmentStats.refetch} />
          : <Metrics items={[
            { label: 'Total appointments', value: appointmentStats.data.totalAppointments },
            { label: 'Pending', value: appointmentStats.data.pendingAppointments },
            { label: 'Confirmed', value: appointmentStats.data.confirmedAppointments },
            { label: 'Completed', value: appointmentStats.data.completedAppointments },
            { label: 'Cancelled', value: appointmentStats.data.cancelledAppointments },
          ]} />}
      </section>
    </>
  )
}
