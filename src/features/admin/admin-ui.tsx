import { buttonVariants } from '@/shared/ui/button-variants'
import { StateMessage } from '@/shared/ui/StateMessage'

export function AdminReadState({ query, label }: {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown }
  label: string
}) {
  if (query.isPending) return <StateMessage state="loading" title={`Loading ${label}`} description="Fetching the latest records from Mindful." />
  if (!query.isError) return null
  return <div className="space-y-2">
    <StateMessage state="error" title={`Could not load ${label}`} description="Try again to request the latest records." />
    <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={() => void query.refetch()}>Retry {label}</button>
  </div>
}

