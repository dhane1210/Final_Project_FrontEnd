import { useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { buttonVariants } from '@/shared/ui/button-variants'
import { statusLabels } from '@/features/doctor/scheduling/scheduling-api'
import { PatientState } from '../PatientState'
import { appointments, displayTime, patientAppointment } from '../patient-api'
import { bookingPath } from './booking-api'

export function AppointmentHistory({ accountId }: { accountId: number }) {
  const visits = useQuery(appointments(accountId))
  const location = useLocation()
  const [filter, setFilter] = useState('all')
  const submittedStatus = location.state?.accountId === accountId
    ? patientAppointment.shape.status.safeParse(location.state.status).data : undefined
  const visible = (visits.data ?? []).filter(visit => filter === 'all' || visit.status === filter)
    .sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt))

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-accent p-5 text-accent-foreground sm:p-7">
        <div className="space-y-2">
          <CalendarDays aria-hidden="true" className="size-6 text-primary" />
          <h1 className="text-2xl font-bold sm:text-3xl">My appointments</h1>
          <p className="text-sm">Track the status of appointments you’ve requested.</p>
        </div>
        <Link to={bookingPath} className={buttonVariants()}>Book an appointment</Link>
      </header>
      {submittedStatus && <p role="status" className="rounded-md border border-border bg-card p-3 text-sm">
        Booking submitted. Status at submission: <strong>{statusLabels[submittedStatus]}</strong>.
        {submittedStatus === 'PENDING' && ' Pending appointments require doctor confirmation.'}
      </p>}
      {visits.isPending ? <PatientState state="loading" title="Appointments" description="Loading your appointment history." />
        : visits.isError ? <PatientState state="error" title="Appointments" description="Your appointment history could not be loaded." retry={visits.refetch} />
        : visits.data.length === 0 ? <PatientState state="empty" title="No appointments" description="Appointments you request will appear here." />
        : <>
          <label className="block max-w-xs space-y-1 text-sm font-semibold">
            <span>Filter by status</span>
            <select className="block min-h-10 w-full rounded-md border border-input bg-card px-3 font-normal"
              value={filter} onChange={event => setFilter(event.target.value)}>
              <option value="all">All statuses</option>
              {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
          {visible.length === 0 ? <PatientState state="empty" title="No matching appointments" description="Choose another status to see more appointments." />
            : <ul className="space-y-3">
              {visible.map(visit => <li key={visit.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 wrap-anywhere">
                <div className="min-w-0 space-y-1">
                  <h2 className="font-bold">{visit.doctorName ?? 'Appointment'}</h2>
                  <p className="text-sm text-muted-foreground">
                    <time dateTime={visit.scheduledAt}>{displayTime(visit.scheduledAt)}</time>
                    {visit.hospital && <span> · {visit.hospital.name}</span>}
                  </p>
                </div>
                <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground">{statusLabels[visit.status]}</span>
              </li>)}
            </ul>}
        </>}
      <p className="text-sm text-muted-foreground">Only the assigned doctor can cancel an appointment in Mindful.</p>
    </>
  )
}
