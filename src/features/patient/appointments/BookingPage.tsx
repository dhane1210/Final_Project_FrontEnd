import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, Search, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { buttonVariants } from '@/shared/ui/button-variants'
import { schedulingError, responseStatus } from '@/features/doctor/scheduling/scheduling-api'
import { PatientState } from '../PatientState'
import { appointments, displayTime } from '../patient-api'
import { appointmentHistoryPath, availableDoctors, bookAppointment, bookingHospitals, bookingSlots, type AvailableDoctor } from './booking-api'

const inputClass = 'min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal'

export function BookingPage({ accountId }: { accountId: number }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const doctors = useQuery(availableDoctors(accountId))
  const [search, setSearch] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [doctor, setDoctor] = useState<AvailableDoctor>()
  const [hospitalId, setHospitalId] = useState<number>()
  const [slotId, setSlotId] = useState<number>()
  const [reason, setReason] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const hospitalOptions = bookingHospitals(accountId, doctor?.id ?? 0)
  const slotOptions = bookingSlots(accountId, doctor?.id ?? 0, hospitalId ?? 0)
  const hospitals = useQuery({ ...hospitalOptions, enabled: !!doctor })
  const slots = useQuery({ ...slotOptions, enabled: !!doctor && hospitalId != null })
  const hospital = hospitals.data?.find(item => item.id === hospitalId)
  const times = (slots.data ?? []).filter(slot => slot.isAvailable && Date.parse(slot.startTime) > Date.now())
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  const slot = times.find(item => item.id === slotId)
  const staleSelection = slotId != null && slots.isSuccess && !slot
  const available = doctors.data ?? []
  const specialties = [...new Set(available.flatMap(item => item.specialty ? [item.specialty] : []))].sort()
  const term = search.trim().toLowerCase()
  const matching = available.filter(item =>
    item.user.username.toLowerCase().includes(term) && (!specialty || item.specialty === specialty))

  const book = useMutation({
    mutationFn: bookAppointment,
    retry: false,
    onError: error => {
      if ([400, 401, 404, 409].includes(responseStatus(error) ?? 0)) {
        setSlotId(undefined)
        setReviewing(false)
      }
    },
    onSettled: (_data, error, request) => {
      if (error && ![400, 401, 404, 409].includes(responseStatus(error) ?? 0)) return
      // Refresh the scope submitted, even if the user has navigated away.
      return Promise.all([
        client.invalidateQueries({ queryKey: availableDoctors(accountId).queryKey }),
        client.invalidateQueries({ queryKey: bookingHospitals(accountId, request.doctorId).queryKey }),
        client.invalidateQueries({ queryKey: bookingSlots(accountId, request.doctorId, request.hospitalId).queryKey }),
        client.invalidateQueries({ queryKey: appointments(accountId).queryKey }),
      ])
    },
  })

  return (
    <>
      <Link to={appointmentHistoryPath} className={buttonVariants({ variant: 'ghost' })}>
        <ArrowLeft aria-hidden="true" /> My appointments
      </Link>
      <header className="space-y-2 rounded-xl bg-accent p-5 text-accent-foreground sm:p-7">
        <Stethoscope aria-hidden="true" className="size-6 text-primary" />
        <h1 className="text-2xl font-bold sm:text-3xl">Book an appointment</h1>
        <p className="text-sm">Find a doctor, pick an available time, and review your appointment request.</p>
      </header>
      <fieldset disabled={book.isPending} className="space-y-4">
        <legend className="sr-only">Appointment selection</legend>
        <section aria-labelledby="find-doctor" className="space-y-3">
          <h2 id="find-doctor" className="text-lg font-bold">Choose a doctor</h2>
          {doctors.isPending ? <PatientState state="loading" title="Doctors" description="Finding doctors with available appointments." />
            : doctors.isError ? <PatientState state="error" title="Doctors" description="Doctor options could not be loaded." retry={doctors.refetch} />
            : available.length === 0 ? <PatientState state="empty" title="No doctors with available slots" description="Check again when more appointments are available." />
            : <>
              <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[2fr_1fr]">
                <label className="min-w-0 space-y-1 text-sm font-semibold">
                  <span>Search doctors</span>
                  <span className="relative block"><Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                    <input type="search" className={`${inputClass} pl-9`} placeholder="Search by name" value={search}
                      onChange={event => setSearch(event.target.value)} />
                  </span>
                </label>
                <label className="min-w-0 space-y-1 text-sm font-semibold">
                  <span>Specialty</span>
                  <select className={inputClass} value={specialty} onChange={event => setSpecialty(event.target.value)}>
                    <option value="">All specialties</option>
                    {specialties.map(value => <option key={value}>{value}</option>)}
                  </select>
                </label>
              </div>
              {matching.length === 0 ? <PatientState state="empty" title="No matching doctors" description="Try another name or specialty." />
                : <ul className="grid gap-3 sm:grid-cols-2">
                  {matching.map(item => (
                    <li key={item.id} className="min-w-0">
                      <button type="button" aria-pressed={doctor?.id === item.id}
                        className="flex h-full w-full items-start gap-3 rounded-xl border border-border bg-card p-4 text-left hover:border-primary aria-pressed:border-primary aria-pressed:bg-accent"
                        onClick={() => {
                          if (doctor?.id === item.id) return
                          setDoctor(item)
                          setHospitalId(undefined)
                          setSlotId(undefined)
                          setReviewing(false)
                          book.reset()
                        }}>
                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground">
                          <Stethoscope aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 space-y-1 wrap-anywhere">
                          <span className="block font-bold">{item.user.username}</span>
                          {item.specialty && <span className="block text-sm text-muted-foreground">{item.specialty}</span>}
                          {item.badgeTier && <span className="block text-xs font-medium text-muted-foreground capitalize">{item.badgeTier.toLowerCase()}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>}
            </>}
        </section>

        {doctor && <section aria-labelledby="choose-slot" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <h2 id="choose-slot" className="flex items-center gap-2 text-lg font-bold">
            <CalendarDays aria-hidden="true" className="size-5 text-primary" /> Choose a hospital and time
          </h2>
          <p className="text-sm text-muted-foreground wrap-anywhere">Appointments with {doctor.user.username}</p>
          {hospitals.isPending ? <PatientState state="loading" title="Hospitals" description="Loading the doctor’s hospital options." />
            : hospitals.isError ? <PatientState state="error" title="Hospitals" description="Could not load hospital options." retry={hospitals.refetch} />
            : hospitals.data.length === 0 ? <PatientState state="empty" title="No associated hospitals" description="Choose another doctor to continue." />
            : <label className="block max-w-md space-y-1 text-sm font-semibold">
              <span>Hospital</span>
              <select className={inputClass} value={hospital?.id ?? ''} onChange={event => {
                setHospitalId(event.target.value ? Number(event.target.value) : undefined)
                setSlotId(undefined)
                setReviewing(false)
                book.reset()
              }}>
                <option value="">Choose a hospital</option>
                {hospitals.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>}
          {hospital?.address && <p className="text-sm text-muted-foreground wrap-anywhere">{hospital.address}</p>}
          {hospital && (slots.isPending ? <PatientState state="loading" title="Available times" description="Loading the current schedule." />
            : slots.isError ? <PatientState state="error" title="Available times" description="Could not load times for this hospital." retry={slots.refetch} />
            : times.length === 0 ? <PatientState state="empty" title="No available times" description="Choose another hospital or doctor." />
            : <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Available times</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {times.map(item => <label key={item.id}
                  className="flex items-center gap-2 rounded-md border border-border p-3 text-sm font-medium has-checked:border-primary has-checked:bg-accent">
                  <input type="radio" name="appointment-slot" checked={item.id === slotId} onChange={() => {
                    setSlotId(item.id)
                    setReviewing(false)
                    book.reset()
                  }} />
                  <time dateTime={item.startTime}>{displayTime(item.startTime)}</time>
                </label>)}
              </div>
            </fieldset>)}
          <label className="block space-y-1 text-sm font-semibold">
            <span>Reason for visit (optional)</span>
            <textarea className={`${inputClass} resize-y`} maxLength={255} rows={2} value={reason}
              onChange={event => setReason(event.target.value)} />
          </label>
          {staleSelection && !book.isError && <p role="status" className="text-sm text-destructive">The selected time is no longer available. Choose another time.</p>}
          {book.isError && <p role="alert" className="text-sm text-destructive">
            {schedulingError(book.error, 'That time is no longer available. Choose a new time. Your reason draft was kept.')}
          </p>}
          {!reviewing && <button type="button" className={buttonVariants()} disabled={!hospital || !slot || slots.isFetching || slots.isError}
            onClick={() => setReviewing(true)}>Review booking</button>}
        </section>}
      </fieldset>
      {reviewing && doctor && hospital && slot && <form aria-label="Booking review" className="space-y-4 rounded-xl border border-border bg-card p-5"
        onSubmit={event => {
          event.preventDefault()
          if (book.isPending || slots.isFetching || slots.isError) return
          book.mutate({
            doctorId: doctor.id, hospitalId: hospital.id, availabilitySlotId: slot.id,
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          }, { onSuccess: ({ status }) => navigate(appointmentHistoryPath, { replace: true, state: { accountId, status } }) })
        }}>
        <h2 className="text-lg font-bold">Review booking</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="min-w-0"><dt className="text-muted-foreground">Doctor</dt><dd className="font-semibold wrap-anywhere">{doctor.user.username}</dd></div>
          <div className="min-w-0"><dt className="text-muted-foreground">Hospital</dt><dd className="font-semibold wrap-anywhere">{hospital.name}</dd></div>
          <div><dt className="text-muted-foreground">Time</dt><dd className="font-semibold"><time dateTime={slot.startTime}>{displayTime(slot.startTime)}</time></dd></div>
        </dl>
        <p className="text-sm text-muted-foreground">Submitting sends your request to the doctor for confirmation.</p>
        <div className="flex flex-wrap gap-2">
          <button className={buttonVariants()} disabled={book.isPending || slots.isFetching || slots.isError}>
            {book.isPending ? 'Submitting…' : 'Submit booking'}
          </button>
          <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={book.isPending}
            onClick={() => setReviewing(false)}>Change selection</button>
        </div>
      </form>}
    </>
  )
}
