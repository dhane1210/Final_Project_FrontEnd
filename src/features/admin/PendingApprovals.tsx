import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useRef, useState } from 'react'
import { buttonVariants } from '@/shared/ui/button-variants'
import { StateMessage } from '@/shared/ui/StateMessage'
import { adminAccounts, decideDoctor, pendingDoctors, type DirectoryAccount, type DoctorDecision } from './admin-api'
import { fieldClass, joined, panelClass } from './admin-display'
import { AdminReadState } from './admin-ui'

type Decision = { doctor: DirectoryAccount; action: DoctorDecision }

function DecisionDialog({ decision, pending, error, cancel, confirm }: {
  decision: Decision
  pending: boolean
  error: string
  cancel: () => void
  confirm: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  const verb = decision.action === 'approve' ? 'Approve' : 'Reject'
  return <dialog ref={dialog} aria-labelledby="decision-title" aria-describedby="decision-description"
    className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md space-y-4 overflow-auto rounded-xl border border-border bg-card p-5 text-foreground backdrop:bg-black/50"
    onCancel={event => { event.preventDefault(); if (!pending) cancel() }}>
    <h3 id="decision-title" className="text-lg font-bold">{verb} doctor account?</h3>
    <p id="decision-description" className="text-sm wrap-anywhere">
      {decision.doctor.username} ({decision.doctor.email}) {decision.action === 'approve'
        ? 'will be able to sign in as a doctor.' : 'will be unable to sign in as a doctor.'}
    </p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={cancel} disabled={pending}>Cancel</button>
      <button type="button" className={buttonVariants()} onClick={confirm} disabled={pending}>
        {pending ? 'Saving decision…' : `Confirm ${verb.toLowerCase()}`}
      </button>
    </div>
  </dialog>
}

export function PendingApprovals({ id }: { id: number }) {
  const client = useQueryClient()
  const query = useQuery(pendingDoctors(id))
  const [search, setSearch] = useState('')
  const [decision, setDecision] = useState<Decision | null>(null)
  const [notice, setNotice] = useState('')
  const busy = useRef(false)
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: pendingDoctors(id).queryKey }),
    client.invalidateQueries({ queryKey: adminAccounts(id).queryKey }),
  ])
  const mutation = useMutation({
    mutationFn: ({ doctor, action }: Decision) => decideDoctor(doctor.id, action),
    retry: false,
    onSuccess: async (_, { doctor, action }) => {
      setDecision(null)
      setNotice(`${doctor.username} was ${action === 'approve' ? 'approved' : 'rejected'}.`)
      await refresh()
    },
    onError: async error => {
      if (axios.isAxiosError(error) && (error.response?.status === 409 || error.response?.status === 404)) {
        setDecision(null)
        setNotice('This request is no longer pending. The approval queue has been refreshed.')
        await refresh()
      }
    },
    onSettled: () => { busy.current = false },
  })

  const term = search.trim().toLowerCase()
  const visible = query.data?.filter(doctor => doctor.username.toLowerCase().includes(term) || doctor.email.toLowerCase().includes(term)) ?? []
  return <div className="space-y-4">
    <p role="status" className="text-sm font-medium empty:hidden">{notice}</p>
    <AdminReadState query={query} label="pending doctors" />
    {query.isSuccess && <>
      <label className="block space-y-1 text-sm font-medium">Search pending doctors
        <input className={fieldClass} type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name or email" />
      </label>
      {visible.length ? <ul className="space-y-3">
        {visible.map(doctor => <li key={doctor.id} className={`${panelClass} flex flex-wrap items-center justify-between gap-3`}>
          <div className="min-w-0 wrap-anywhere">
            <p className="font-semibold">{doctor.username}</p><p className="text-sm text-muted-foreground">{doctor.email}</p>
            <p className="text-sm text-muted-foreground">Registered <time dateTime={doctor.createdAt}>{joined(doctor.createdAt)}</time></p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['approve', 'reject'] as const).map(action => <button key={action} type="button"
              className={buttonVariants({ variant: action === 'approve' ? 'default' : 'secondary' })}
              aria-label={`${action === 'approve' ? 'Approve' : 'Reject'} ${doctor.username}`} disabled={mutation.isPending}
              onClick={() => { mutation.reset(); setNotice(''); setDecision({ doctor, action }) }}>
              {action === 'approve' ? 'Approve' : 'Reject'}
            </button>)}
          </div>
        </li>)}
      </ul> : <StateMessage state="empty" title={query.data.length ? 'No matching requests' : 'No pending doctor requests'}
        description={query.data.length ? 'Try another name or email.' : 'New doctor registrations will appear here.'} />}
    </>}
    {decision && <DecisionDialog decision={decision} pending={mutation.isPending}
      error={mutation.isError ? 'The decision could not be saved. Try again.' : ''}
      cancel={() => { if (!busy.current) setDecision(null) }}
      confirm={() => {
        if (busy.current) return
        busy.current = true
        mutation.mutate(decision)
      }} />}
  </div>
}
