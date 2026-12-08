import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { PatientState } from '@/features/patient/PatientState'
import { displayTime } from '@/features/patient/patient-api'
import {
  associatedHospitals, doctorAvailability, hospitalCatalog, schedulingError, schedulingWrite, shouldRefreshAfterWrite,
} from './scheduling-api'

const hospitalPath = '/appointments/doctor/hospitals'
const availabilityPath = '/appointments/doctor/availability'
const fieldClass = 'mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm font-normal'

export function DoctorScheduling({ accountId }: { accountId: number }) {
  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
    <HospitalAssociations accountId={accountId} />
    <Availability accountId={accountId} />
  </div>
}

function HospitalAssociations({ accountId }: { accountId: number }) {
  const client = useQueryClient()
  const associations = useQuery(associatedHospitals(accountId))
  const catalog = useQuery(hospitalCatalog(accountId))
  const [hospitalId, setHospitalId] = useState('')
  const [removing, setRemoving] = useState<number>()
  const change = useMutation({
    mutationFn: ({ id, remove }: { id: number; remove: boolean }) => remove
      ? apiClient.delete(`${hospitalPath}/${id}`, schedulingWrite)
      : apiClient.post(`${hospitalPath}/${id}`, undefined, schedulingWrite),
    retry: false,
    onSettled: (_data, error) => shouldRefreshAfterWrite(error) ? Promise.all([
      client.invalidateQueries({ queryKey: associatedHospitals(accountId).queryKey }),
      client.invalidateQueries({ queryKey: doctorAvailability(accountId).queryKey }),
    ]) : undefined,
  })
  const options = (catalog.data ?? []).filter(item => !associations.data?.some(link => item.id === link.id))
  const selectedHospital = options.find(item => String(item.id) === hospitalId)

  return (
    <section aria-labelledby="scheduling-hospitals" className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="scheduling-hospitals" className="flex items-center gap-2 text-lg font-bold">
        <Building2 aria-hidden="true" className="size-5 text-primary" /> Hospital associations
      </h2>
      {associations.isPending ? <PatientState state="loading" title="Associated hospitals" description="Loading your hospitals." />
        : associations.isError ? <PatientState state="error" title="Associated hospitals" description="Your hospitals could not be loaded." retry={associations.refetch} />
        : associations.data.length === 0 ? <PatientState state="empty" title="No associated hospitals" description="Add a hospital before creating availability." />
        : <ul className="divide-y divide-border rounded-md border border-border">
          {associations.data.map(hospital => (
            <li className="space-y-2 p-3 wrap-anywhere" key={hospital.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">{hospital.name}</span>
                {removing !== hospital.id && <button type="button" disabled={change.isPending} className={buttonVariants({ variant: 'ghost' })}
                  aria-label={`Remove ${hospital.name}`} onClick={() => { change.reset(); setRemoving(hospital.id) }}>Remove</button>}
              </div>
              {removing === hospital.id && <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
                <p>Remove {hospital.name} from your associations?</p>
                {change.isError && <p role="alert" className="text-destructive">{schedulingError(change.error,
                  'This hospital still has a slot or a pending or confirmed appointment.')}</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={buttonVariants()} disabled={change.isPending}
                    onClick={() => change.mutate({ id: hospital.id, remove: true }, { onSuccess: () => setRemoving(undefined) })}>
                    {change.isPending ? 'Removing…' : 'Confirm hospital removal'}
                  </button>
                  <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={change.isPending}
                    onClick={() => { change.reset(); setRemoving(undefined) }}>Cancel</button>
                </div>
              </div>}
            </li>
          ))}
        </ul>}
      {catalog.isPending ? <PatientState state="loading" title="Hospital catalog" description="Loading hospitals you can add." />
        : catalog.isError ? <PatientState state="error" title="Hospital catalog" description="Hospital options could not be loaded." retry={catalog.refetch} />
        : catalog.data.length === 0 ? <PatientState state="empty" title="No hospitals in the directory"
            description="An administrator needs to add a hospital before you can associate it with your schedule." />
        : associations.isSuccess && (options.length ? <form className="space-y-2" onSubmit={event => {
          event.preventDefault()
          if (!selectedHospital || change.isPending) return
          setRemoving(undefined)
          change.mutate({ id: selectedHospital.id, remove: false }, { onSuccess: () => setHospitalId('') })
        }}>
          <label className="block text-sm font-semibold">Hospital to add
            <select className={fieldClass} value={selectedHospital?.id ?? ''} disabled={change.isPending}
              onChange={event => setHospitalId(event.target.value)}>
              <option value="">Choose a hospital</option>
              {options.map(hospital => <option key={hospital.id} value={hospital.id}>{hospital.name}</option>)}
            </select>
          </label>
          <button className={buttonVariants()} disabled={!selectedHospital || change.isPending}>
            {change.isPending && !change.variables?.remove ? 'Adding…' : 'Add hospital'}
          </button>
        </form> : <p className="text-sm text-muted-foreground">No other hospitals are available to add.</p>)}
      {change.isError && !change.variables?.remove && <p role="alert" className="text-sm text-destructive">
        {schedulingError(change.error, 'That hospital is already associated with your account.')}
      </p>}
    </section>
  )
}

function Availability({ accountId }: { accountId: number }) {
  const client = useQueryClient()
  const associations = useQuery(associatedHospitals(accountId))
  const options = doctorAvailability(accountId)
  const availability = useQuery(options)
  const [hospitalId, setHospitalId] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [validation, setValidation] = useState('')
  const [removing, setRemoving] = useState<number>()
  const selectedHospital = associations.data?.find(item => String(item.id) === hospitalId)
  const refresh = () => client.invalidateQueries({ queryKey: options.queryKey })
  const create = useMutation({
    mutationFn: (slot: { hospitalId: number; startTime: string; endTime: string }) =>
      apiClient.post(availabilityPath, slot, schedulingWrite),
    retry: false,
    onSettled: (_data, error) => shouldRefreshAfterWrite(error) ? refresh() : undefined,
  })
  const remove = useMutation({
    mutationFn: (id: number) => apiClient.delete(`${availabilityPath}/${id}`, schedulingWrite),
    retry: false,
    onSettled: (_data, error) => shouldRefreshAfterWrite(error) ? refresh() : undefined,
  })

  return (
    <section aria-labelledby="scheduling-availability" className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="scheduling-availability" className="flex items-center gap-2 text-lg font-bold">
        <CalendarPlus aria-hidden="true" className="size-5 text-primary" /> Available slots
      </h2>
      <p className="text-sm text-muted-foreground">Enter local scheduling times. Only future, unbooked slots are listed.</p>
      {associations.isSuccess && associations.data.length > 0 && <form aria-label="Create availability" className="space-y-3 rounded-xl border border-border bg-muted p-4"
        onSubmit={event => {
          event.preventDefault()
          if (!selectedHospital || create.isPending) return
          const start = Date.parse(startTime)
          const end = Date.parse(endTime)
          if (!Number.isFinite(start) || !Number.isFinite(end) || start <= Date.now() || end <= start) {
            setValidation('Choose a future start and an end time after it.')
            return
          }
          setValidation('')
          create.mutate({ hospitalId: selectedHospital.id, startTime, endTime }, {
            onSuccess: () => { setStartTime(''); setEndTime('') },
          })
        }}>
        <fieldset disabled={create.isPending} className="space-y-3">
          <label className="block text-sm font-semibold">Hospital for slot
            <select className={fieldClass} required value={selectedHospital?.id ?? ''} onChange={event => setHospitalId(event.target.value)}>
              <option value="">Choose a hospital</option>
              {associations.data.map(hospital => <option key={hospital.id} value={hospital.id}>{hospital.name}</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="min-w-0 text-sm font-semibold">Starts at
              <input className={fieldClass} type="datetime-local" required value={startTime}
                onChange={event => { setValidation(''); setStartTime(event.target.value) }} />
            </label>
            <label className="min-w-0 text-sm font-semibold">Ends at
              <input className={fieldClass} type="datetime-local" required value={endTime}
                onChange={event => { setValidation(''); setEndTime(event.target.value) }} />
            </label>
          </div>
          {validation && <p role="alert" className="text-sm text-destructive">{validation}</p>}
          {create.isError && <p role="alert" className="text-sm text-destructive">
            {schedulingError(create.error, 'That time overlaps an existing slot. Choose a different time.')}
          </p>}
          <button className={buttonVariants()} disabled={!selectedHospital || create.isPending}>{create.isPending ? 'Saving…' : 'Add availability'}</button>
        </fieldset>
      </form>}
      {availability.isPending ? <PatientState state="loading" title="Availability" description="Loading your schedule." />
        : availability.isError ? <PatientState state="error" title="Availability" description="Available slots could not be loaded." retry={availability.refetch} />
        : availability.data.length === 0 ? <PatientState state="empty" title="No available slots" description="New unbooked slots will appear here." />
        : <ul className="divide-y divide-border rounded-md border border-border">
          {[...availability.data].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime)).map(slot => (
            <li key={slot.id} className="space-y-2 p-3 wrap-anywhere">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{slot.hospital.name}</p>
                  <p className="text-sm text-muted-foreground"><time dateTime={slot.startTime}>{displayTime(slot.startTime)}</time>
                    {' to '}<time dateTime={slot.endTime}>{displayTime(slot.endTime)}</time></p>
                </div>
                {removing !== slot.id && <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
                  onClick={() => { remove.reset(); setRemoving(slot.id) }}>Remove slot</button>}
              </div>
              {removing === slot.id && <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
                <p>Remove this availability slot?</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={buttonVariants()} disabled={remove.isPending}
                    onClick={() => remove.mutate(slot.id, { onSuccess: () => setRemoving(undefined) })}>
                    {remove.isPending ? 'Removing…' : 'Confirm slot removal'}
                  </button>
                  <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
                    onClick={() => { remove.reset(); setRemoving(undefined) }}>Cancel</button>
                </div>
              </div>}
            </li>
          ))}
        </ul>}
      {remove.isError && <p role="alert" className="text-sm text-destructive">
        {schedulingError(remove.error, 'This slot can no longer be removed. It may have been booked.')}
      </p>}
    </section>
  )
}
