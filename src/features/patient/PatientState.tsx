import { buttonVariants } from '@/shared/ui/button-variants'
import { StateMessage } from '@/shared/ui/StateMessage'

export function PatientState({ state, title, description, retry }: {
  state: 'loading' | 'empty' | 'error'
  title: string
  description: string
  retry?: () => void
}) {
  return (
    <div className="space-y-2">
      <StateMessage state={state} title={title} description={description} />
      {retry && <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={retry}>
        Retry {title.toLowerCase()}
      </button>}
    </div>
  )
}
