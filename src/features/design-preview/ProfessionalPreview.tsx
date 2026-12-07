import { ProfessionalLayout } from '@/app/layouts/ProfessionalLayout'

const items = [
  { label: 'Overview', to: '/preview/professional' },
  { label: 'Community preview', to: '/preview/community' },
]

const statistics = [
  { label: 'Consultations today', value: 3 },
  { label: 'Follow-ups due', value: 2 },
  { label: 'Groups supported', value: 4 },
]

const appointments = [
  { time: '09:30', reference: 'Sample patient 01', visit: 'Initial consultation', status: 'Confirmed' },
  { time: '11:00', reference: 'Sample patient 02', visit: 'Follow-up', status: 'Confirmed' },
  { time: '14:15', reference: 'Sample patient 03', visit: 'Follow-up', status: 'Pending' },
]

export function ProfessionalPreview() {
  return (
    <ProfessionalLayout heading="Practice overview" items={items}>
      <p className="text-sm text-muted-foreground">Example schedule and caseload. All records are fictional.</p>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {statistics.map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-heading text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section className="rounded-xl border border-border bg-card">
        <h2 id="schedule-heading" className="px-4 py-3 font-bold">Upcoming consultations</h2>
        <div role="region" aria-labelledby="schedule-heading" tabIndex={0} className="overflow-x-auto">
          <table aria-labelledby="schedule-heading" className="w-full min-w-[32rem] text-left text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                {['Time', 'Patient', 'Visit', 'Status'].map(column => (
                  <th key={column} scope="col" className="px-4 py-3 font-semibold">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {appointments.map(({ time, reference, visit, status }) => (
                <tr key={reference} className="border-t border-border">
                  <td className="px-4 py-3 tabular-nums"><time dateTime={time}>{time}</time></td>
                  <th scope="row" className="px-4 py-3 font-medium">{reference}</th>
                  <td className="px-4 py-3">{visit}</td>
                  <td className="px-4 py-3">
                    <span className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${status === 'Confirmed' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground'}`}>{status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">Follow-ups</h2>
        <ul className="mt-2 divide-y divide-border text-sm">
          <li className="flex flex-wrap justify-between gap-x-3 py-2"><span>Sample patient 04</span><span className="text-muted-foreground">Check-in due today</span></li>
          <li className="flex flex-wrap justify-between gap-x-3 py-2"><span>Sample patient 05</span><span className="text-muted-foreground">Check-in due tomorrow</span></li>
        </ul>
      </section>
    </ProfessionalLayout>
  )
}
