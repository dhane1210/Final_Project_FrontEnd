import type { ReactNode } from 'react'
import { cn } from '@/shared/utils'
import { ResponsiveNav, type NavigationItem } from './ResponsiveNav'

export function CommunityLayout({ items, children, sidebar }: {
  items: NavigationItem[]
  children: ReactNode
  sidebar?: ReactNode
}) {
  return (
    <div className={cn("grid items-start gap-5 md:grid-cols-[10rem_minmax(0,1fr)]", sidebar && "lg:grid-cols-[10rem_minmax(0,1fr)_15rem]")}>
      <aside className="rounded-xl border border-border bg-card p-2">
        <ResponsiveNav label="Community menu" items={items} vertical />
      </aside>
      <div className="min-w-0 space-y-4">{children}</div>
      {sidebar && <aside aria-label="Discover groups" className="md:col-start-2 lg:col-start-auto">
        {sidebar}
      </aside>}
    </div>
  )
}
