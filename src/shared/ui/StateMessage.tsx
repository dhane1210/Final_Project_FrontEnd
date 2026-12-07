import { CircleAlert, CircleEllipsis, Inbox } from 'lucide-react'

const stateIcons = { loading: CircleEllipsis, empty: Inbox, error: CircleAlert }

export function StateMessage({ state, title, description }: {
  state: keyof typeof stateIcons
  title: string
  description: string
}) {
  const Icon = stateIcons[state]
  return (
    <div role={state === 'error' ? 'alert' : 'status'} className="rounded-xl border border-border bg-card p-5">
      <Icon aria-hidden="true" className={state === 'error' ? 'size-5 text-destructive' : 'size-5 text-primary'} />
      <p className="mt-2 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
