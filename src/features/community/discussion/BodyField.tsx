import { useId } from 'react'
import { bodyLimit, byteCount } from './discussion-api'

export function BodyField({ label, value, onChange, disabled }: {
  label: string
  value: string
  onChange: (text: string) => void
  disabled: boolean
}) {
  const id = useId()
  const bytes = byteCount(value)
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <textarea id={id} value={value} onChange={event => onChange(event.target.value)}
        disabled={disabled} required rows={3} aria-describedby={`${id}-count`}
        aria-invalid={bytes > bodyLimit}
        className="block w-full resize-y rounded-md border border-input bg-background p-2.5 text-sm" />
      <p id={`${id}-count`} className={bytes > bodyLimit ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
        {bytes} / {bodyLimit} UTF-8 bytes{bytes > bodyLimit ? ' · Shorten your message.' : ''}
      </p>
    </div>
  )
}
