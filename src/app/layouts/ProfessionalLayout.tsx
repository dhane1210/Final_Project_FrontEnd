import type { ReactNode } from 'react'
import { ResponsiveNav, type NavigationItem } from './ResponsiveNav'

export function ProfessionalLayout({ heading, items, children }: {
  heading: string
  items: NavigationItem[]
  children: ReactNode
}) {
  return (
    <div className="grid gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="self-start rounded-xl border border-border bg-card p-3">
        <ResponsiveNav label="Professional menu" items={items} vertical />
      </aside>
      <section className="min-w-0 space-y-5">
        <h1 className="text-3xl font-bold">{heading}</h1>
        {children}
      </section>
    </div>
  )
}
