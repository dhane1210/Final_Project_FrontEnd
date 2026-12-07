import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { PatientState } from '@/features/patient/PatientState'
import { displayTime } from '@/features/patient/patient-api'
import { doctorAppointments, doctorAppointmentStats } from '../doctor-api'
import {
  doctorAvailability, managedAppointments, schedulingError, schedulingWrite, shouldRefreshAfterWrite, statusActions,
  statusLabels, type AppointmentStatus,
} from './scheduling-api'

export function DoctorAppointments({ accountId }: { accountId: number }) {
  const client = useQueryClient()
  const options = managedAppointments(accountId)
  const appointments = useQuery(options)
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<{ id: number; status: AppointmentStatus }>()
  const [feedback, setFeedback] = useState('')
  const update = useMutation({
    mutationFn: async ({ id, status, notes }: { id: number; status: AppointmentStatus; notes: string | null }) => {
      await apiClient.patch(`/appointments/${id}/status`, { status, notes }, schedulingWrite)
    },
    retry: false,
    onSettled: (_data, error) => shouldRefreshAfterWrite(error) ? Promise.all([
      client.invalidateQueries({ queryKey: options.queryKey }),
      client.invalidateQueries({ queryKey: doctorAppointmentStats(accountId).queryKey }),
      client.invalidateQueries({ queryKey: doctorAppointments(accountId).queryKey }),
      client.invalidateQueries({ queryKey: doctorAvailability(accountId).queryKey }),
    ]) : undefined,
  })
  const visible = (appointments.data ?? []).filter(visit => filter === 'all' || visit.status === filter)
    .sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt))

  return (
    <section aria-label="Appointment directory" className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <ClipboardList aria-hidden="true" className="size-5 text-primary" /> Appointment directory
          </h2>
          <p className="text-sm text-muted-foreground">Spring allows completion or no-show only after the appointment slot ends.</p>
        </div>
        <label className="text-sm font-semibold">Filter by status
          <select className="mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-2.5 font-normal"
            disabled={update.isPending} value={filter} onChange={event => {
              setFilter(event.target.value)
              setSelected(undefined)
              update.reset()
            }}>
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </header>
      {feedback && <p role="status" className="rounded-md bg-accent p-3 text-sm text-accent-foreground">{feedback}</p>}
      {update.isError && <p role="alert" className="rounded-md border border-border bg-card p-3 text-sm text-destructive">
        {schedulingError(update.error, 'This status change is no longer allowed, or the appointment slot has not ended. The list has been refreshed.')}
      </p>}
      {appointments.isPending ? <PatientState state="loading" title="Appointments" description="Loading your appointment directory." />
        : appointments.isError ? <PatientState state="error" title="Appointments" description="Your appointment directory could not be loaded." retry={appointments.refetch} />
        : visible.length === 0 ? <PatientState state="empty" title={filter === 'all' ? 'No appointments' : 'No matching appointments'}
          description={filter === 'all' ? 'Assigned appointments will appear here.' : 'Choose another status to see more appointments.'} />
        : <ul className="space-y-3">
          {visible.map(visit => {
            const actions = statusActions(visit)
            const isSelected = selected?.id === visit.id
            return <li key={visit.id} className="space-y-3 rounded-xl border border-border bg-card p-4 wrap-anywhere">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-semibold">{visit.userName ?? 'Patient'}</h3>
                  <p className="text-sm text-muted-foreground">
                    <time dateTime={visit.scheduledAt}>{displayTime(visit.scheduledAt)}</time>
                    {visit.hospital && <span> · {visit.hospital.name}</span>}
                  </p>
                </div>
                <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground">{statusLabels[visit.status]}</span>
              </div>
              {actions.length > 0 && <div className="border-t border-border pt-2">
                {!isSelected ? <div className="flex flex-wrap gap-2">
                  {actions.map(status => <button key={status} type="button"
                    className={buttonVariants({ variant: 'secondary' })} disabled={update.isPending}
                    onClick={() => { setFeedback(''); update.reset(); setSelected({ id: visit.id, status }) }}>
                    {status === 'CONFIRMED' ? 'Confirm appointment' : status === 'CANCELLED' ? 'Cancel appointment' : `Mark ${statusLabels[status].toLowerCase()}`}
                  </button>)}
                </div> : selected && <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
                  <p>Change this appointment to {statusLabels[selected.status].toLowerCase()}?</p>
                  {!actions.includes(selected.status) && <p>The appointment has changed. Go back to see the available actions.</p>}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={buttonVariants()} disabled={update.isPending || !actions.includes(selected.status)}
                      onClick={() => {
                        if (!statusActions(visit).includes(selected.status) || update.isPending) return
                        update.mutate({ id: visit.id, status: selected.status, notes: visit.notes ?? null }, { onSuccess: () => {
                          setFeedback(`Appointment marked ${statusLabels[selected.status].toLowerCase()}.`)
                          setSelected(undefined)
                        } })
                      }}>{update.isPending ? 'Updating…' : 'Confirm status change'}</button>
                    <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={update.isPending}
                      onClick={() => { setSelected(undefined); update.reset() }}>Back</button>
                  </div>
                </div>}
              </div>}
            </li>
          })}
        </ul>}
    </section>
  )
}
