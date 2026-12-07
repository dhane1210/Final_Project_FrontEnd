import { buttonVariants } from '@/shared/ui/button-variants'
import { StateMessage } from '@/shared/ui/StateMessage'
import { useAuth } from './auth'

export function SessionCheck() {
  const { status, retry, signOut } = useAuth()
  if (status === 'checking') return <StateMessage state="loading" title="Checking your session" description="Connecting to Mindful." />
  return (
    <div className="space-y-3">
      <StateMessage state="error" title="Could not verify your session" description="Check your connection and try again." />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonVariants()} onClick={retry}>Try again</button>
        <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={signOut}>Sign out</button>
      </div>
    </div>
  )
}
