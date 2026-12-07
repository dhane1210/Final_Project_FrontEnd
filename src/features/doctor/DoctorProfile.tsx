import { useQuery } from '@tanstack/react-query'
import { BadgeCheck } from 'lucide-react'
import { PatientState } from '@/features/patient/PatientState'
import { badgeLabel, doctorProfileQuery } from './doctor-api'

export function DoctorProfile({ accountId }: { accountId: number }) {
  const profile = useQuery(doctorProfileQuery(accountId))
  if (profile.isPending) return <PatientState state="loading" title="Doctor profile" description="Loading your professional details." />
  if (profile.isError) return <PatientState state="error" title="Doctor profile" description="Your professional details could not be loaded." retry={profile.refetch} />

  const doctor = profile.data
  const ranking = [
    { label: 'Ranking points', value: doctor.totalPoints },
    { label: 'Experience points', value: doctor.xpPoints },
    { label: 'Communities credited', value: doctor.communitiesCreated },
    { label: 'Posts credited', value: doctor.postsCreated },
    { label: 'Engagement score', value: doctor.engagementScore },
  ].filter(item => item.value != null)

  return (
    <>
      <section aria-label="Professional details" className="overflow-hidden rounded-xl border border-border bg-card">
        <header className="flex flex-wrap items-start justify-between gap-3 bg-accent p-5 text-accent-foreground sm:p-6">
          <div className="min-w-0 space-y-1">
            <h2 className="text-xl font-bold wrap-anywhere">{doctor.user.username}</h2>
            {doctor.specialty && <p className="text-sm wrap-anywhere">{doctor.specialty}</p>}
          </div>
          {doctor.badgeTier && <span className="inline-flex items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm font-semibold text-secondary-foreground">
            <BadgeCheck aria-hidden="true" className="size-4" /> {badgeLabel(doctor.badgeTier)}
          </span>}
        </header>
        <dl className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <dt className="text-sm text-muted-foreground">License number</dt>
            <dd className="font-semibold wrap-anywhere">{doctor.licenseNo ?? 'Unavailable'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Account type</dt>
            <dd className="font-semibold">Doctor</dd>
          </div>
        </dl>
      </section>
      <section aria-labelledby="ranking-details" className="space-y-3">
        <h2 id="ranking-details" className="text-lg font-bold">Ranking metrics</h2>
        {ranking.length ? <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ranking.map(({ label, value }) => <div key={label} className="rounded-xl border border-border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-heading text-xl font-bold tabular-nums">{value}</dd>
          </div>)}
        </dl> : <PatientState state="empty" title="No ranking metrics" description="Ranking metrics will appear when available." />}
      </section>
    </>
  )
}
