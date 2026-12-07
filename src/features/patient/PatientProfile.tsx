import { useQuery } from '@tanstack/react-query'
import { patientProfile } from './patient-api'
import { PatientState } from './PatientState'

export function PatientProfile({ accountId }: { accountId: number }) {
  const profile = useQuery(patientProfile(accountId))
  const account = profile.data
  const membershipDate = account?.createdAt ? new Date(account.createdAt) : null

  return (
    <>
      <header className="space-y-1 rounded-xl bg-accent p-5 text-accent-foreground">
        <h1 className="text-2xl font-bold sm:text-3xl">Your profile</h1>
        <p className="text-sm">Your Mindful account details.</p>
      </header>
      {profile.isPending ? <PatientState state="loading" title="Profile" description="Loading your account details." />
        : profile.isError ? <PatientState state="error" title="Profile" description="Your account details could not be loaded." retry={profile.refetch} />
        : account && <dl className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2">
          <div><dt className="text-sm text-muted-foreground">Username</dt><dd className="font-semibold wrap-anywhere">{account.username}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Email</dt><dd className="font-semibold wrap-anywhere">{account.email}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Account type</dt><dd className="font-semibold">Patient</dd></div>
          {membershipDate && Number.isFinite(+membershipDate) && <div>
            <dt className="text-sm text-muted-foreground">Member since</dt>
            <dd className="font-semibold"><time dateTime={account.createdAt ?? undefined}>
              {new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(membershipDate)}
            </time></dd>
          </div>}
        </dl>}
    </>
  )
}
