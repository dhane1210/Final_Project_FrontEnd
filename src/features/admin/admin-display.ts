export const panelClass = 'rounded-xl border border-border bg-card p-4 sm:p-5'
export const fieldClass = 'w-full rounded-md border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2'
const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
export const joined = (value: string) => date.format(new Date(value))
