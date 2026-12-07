import { Menu } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { buttonVariants } from '@/shared/ui/button-variants'
import { cn } from '@/shared/utils'

export interface NavigationItem {
  label: string
  to: string
}

export function ResponsiveNav({ label, items, vertical = false }: {
  label: string
  items: NavigationItem[]
  vertical?: boolean
}) {
  const location = useLocation()
  const [openLocation, setOpenLocation] = useState<string | null>(null)
  const open = openLocation === location.key
  const listId = useId()
  const toggle = useRef<HTMLButtonElement>(null)

  return (
    <nav
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open && toggle.current?.getClientRects().length) {
          setOpenLocation(null)
          toggle.current.focus()
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        className={cn(buttonVariants({ variant: 'ghost' }), 'md:hidden')}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpenLocation(open ? null : location.key)}
      >
        <Menu aria-hidden="true" />
        {label}
      </button>
      <ul id={listId} className={cn(
        'gap-1 md:flex',
        vertical ? 'flex-col' : 'flex-col md:flex-row',
        open ? 'mt-2 flex md:mt-0' : 'hidden',
      )}>
        {items.map(({ label, to }) => (
          <li key={to}>
            <NavLink
              end
              to={to}
              onClick={() => {
                if (open) toggle.current?.focus()
                setOpenLocation(null)
              }}
              className={({ isActive }) => cn(
                buttonVariants({ variant: 'ghost' }),
                'w-full justify-start',
                isActive && 'bg-accent font-semibold text-accent-foreground',
              )}
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
