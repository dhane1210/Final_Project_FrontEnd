import { useQueries, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { communityPath } from '@/features/community/community-api'
import { CalendarDays, HeartHandshake, UsersRound } from 'lucide-react'
import type { Account } from '@/features/auth/auth'
import { appointments, communityMeetings, displayTime, joinedCommunities } from './patient-api'
import { appointmentHistoryPath } from './appointments/booking-api'
import { PatientState } from './PatientState'

const listClass = 'divide-y divide-border rounded-xl border border-border bg-card'

export function PatientDashboard({ account }: { account: Account }) {
  const communities = useQuery(joinedCommunities(account.id))
  const visits = useQuery(appointments(account.id))
  const groups = communities.data ?? []
  const meetings = useQueries({ queries: groups.map(group => communityMeetings(account.id, group.id)) })
  const failedMeetings = meetings.filter(query => query.isError)
  const loadingMeetings = meetings.some(query => query.isPending)
  const now = Date.now()
  const upcomingAppointments = (visits.data ?? [])
    .filter(visit => ['PENDING', 'CONFIRMED'].includes(visit.status) && Date.parse(visit.scheduledAt) >= now)
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))
    .slice(0, 3)
  const upcomingMeetings = groups.flatMap((group, index) =>
    (meetings[index]?.data ?? []).map(meeting => ({ ...meeting, groupName: group.name })))
    .filter(meeting => meeting.isActive && Date.parse(meeting.startTime) >= now)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .slice(0, 3)

  return (
    <>
      <header className="space-y-2 rounded-xl bg-accent p-5 text-accent-foreground sm:p-7">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <HeartHandshake aria-hidden="true" className="size-5" /> Welcome, {account.username}
        </div>
        <h1 className="text-2xl font-bold sm:text-3xl">Your Mindful community</h1>
        <p className="text-sm">Catch up with your groups and see what’s coming up.</p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="joined" className="min-w-0 space-y-3">
          <h2 id="joined" className="flex items-center gap-2 text-lg font-bold">
            <UsersRound aria-hidden="true" className="size-5 text-primary" /> Joined communities
          </h2>
          {communities.isPending ? <PatientState state="loading" title="Joined communities" description="Finding your groups." />
            : communities.isError ? <PatientState state="error" title="Joined communities" description="Your groups could not be loaded." retry={communities.refetch} />
            : groups.length === 0 ? <PatientState state="empty" title="No joined communities" description="Groups you join will appear here." />
            : <ul className="space-y-3">
              {groups.map(group => (
                <li key={group.id} className="space-y-2 rounded-xl border border-border bg-card p-4 wrap-anywhere">
                  <h3 className="font-bold"><Link className="text-primary hover:underline" to={communityPath(group.id)}>{group.name}</Link></h3>
                  {group.description && <p className="text-sm text-muted-foreground">{group.description}</p>}
                  {group.topicTag && <span className="inline-block rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">{group.topicTag}</span>}
                </li>
              ))}
            </ul>}
        </section>
        <div className="min-w-0 space-y-5">
          <section aria-labelledby="appointments" className="space-y-3">
            <h2 id="appointments" className="flex items-center gap-2 text-lg font-bold">
              <CalendarDays aria-hidden="true" className="size-5 text-primary" /> Upcoming appointments
            </h2>
            <Link to={appointmentHistoryPath} className="inline-block text-sm font-semibold text-primary underline">View appointments</Link>
            {visits.isPending ? <PatientState state="loading" title="Appointments" description="Checking your schedule." />
              : visits.isError ? <PatientState state="error" title="Appointments" description="Your appointments could not be loaded." retry={visits.refetch} />
              : upcomingAppointments.length === 0 ? <PatientState state="empty" title="No upcoming appointments" description="Pending and confirmed appointments will appear here." />
              : <ul className={listClass}>
                {upcomingAppointments.map(visit => (
                  <li key={visit.id} className="space-y-1 p-4 text-sm wrap-anywhere">
                    <p className="font-bold">{visit.doctorName ?? 'Appointment'}</p>
                    {visit.hospital && <p className="text-muted-foreground">{visit.hospital.name}</p>}
                    <time dateTime={visit.scheduledAt} className="block text-muted-foreground">{displayTime(visit.scheduledAt)}</time>
                    <span className="inline-block rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground">
                      {visit.status === 'CONFIRMED' ? 'Confirmed' : 'Pending'}
                    </span>
                  </li>
                ))}
              </ul>}
          </section>
          <section aria-labelledby="meetings" className="space-y-3">
            <h2 id="meetings" className="text-lg font-bold">Community meetings</h2>
            {communities.isError ? <PatientState state="error" title="Community meetings" description="Load joined communities to check their meetings." />
              : <>
                {upcomingMeetings.length > 0 && <ul className={listClass}>
                  {upcomingMeetings.map(meeting => (
                    <li key={meeting.id} className="space-y-1 p-4 text-sm wrap-anywhere">
                      <p className="font-bold">{meeting.title ?? 'Community meeting'}</p>
                      <p className="text-muted-foreground">{meeting.groupName}</p>
                      <time dateTime={meeting.startTime} className="block text-muted-foreground">{displayTime(meeting.startTime)}</time>
                    </li>
                  ))}
                </ul>}
                {(communities.isPending || loadingMeetings) &&
                  <PatientState state="loading" title="Community meetings" description="Checking group schedules." />}
                {failedMeetings.length > 0 &&
                  <PatientState state="error" title="Community meetings" description="Some group schedules could not be loaded."
                    retry={() => failedMeetings.forEach(query => void query.refetch())} />}
                {!communities.isPending && !loadingMeetings && failedMeetings.length === 0 && upcomingMeetings.length === 0 &&
                  <PatientState state="empty" title="No upcoming community meetings" description="Upcoming meetings from your joined groups will appear here." />}
              </>}
          </section>
        </div>
      </div>
    </>
  )
}
