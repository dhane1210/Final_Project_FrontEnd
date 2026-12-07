import { cva } from 'class-variance-authority'
import { cn } from '@/shared/utils'

const variants = cva(
  'inline-flex disabled:opacity-60 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 [&_svg]:size-4',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        secondary: "bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
        ghost: 'hover:bg-accent hover:text-accent-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function buttonVariants(options?: Parameters<typeof variants>[0]) {
  return cn(variants(options))
}
