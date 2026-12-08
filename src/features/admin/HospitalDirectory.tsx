import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { buttonVariants } from '@/shared/ui/button-variants'
import { StateMessage } from '@/shared/ui/StateMessage'
import { adminHospitals, saveHospital, type Hospital, type HospitalFields } from './admin-api'
import { fieldClass, panelClass } from './admin-display'
import { AdminReadState } from './admin-ui'

const blank = { name: '', address: '', contactNumber: '', website: '' }
const inputs = [
  { name: 'name', label: 'Hospital name', required: true },
  { name: 'address', label: 'Address', required: true },
  { name: 'contactNumber', label: 'Contact number', type: 'tel' },
  { name: 'website', label: 'Website', type: 'url' },
] as const

const hospitalQueryKeys = new Set([
  'hospital-catalog', 'associated-hospitals', 'availability', 'appointment-management',
  'appointments', 'booking-hospitals', 'booking-slots',
])

export function HospitalDirectory({ id }: { id: number }) {
  const client = useQueryClient()
  const catalog = useQuery(adminHospitals(id))
  const [search, setSearch] = useState('')
  const [fields, setFields] = useState<HospitalFields>(blank)
  const [editing, setEditing] = useState<Hospital>()
  const [validation, setValidation] = useState('')
  const [notice, setNotice] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)
  const saving = useRef(false)
  const save = useMutation({
    mutationFn: ({ draft, editingId }: { draft: HospitalFields; editingId?: number }) => saveHospital(draft, editingId),
    retry: false,
    onSuccess: async (_, { editingId }) => {
      setNotice(editingId === undefined ? 'Hospital added.' : 'Hospital updated.')
      setFields(blank)
      setEditing(undefined)
      await client.invalidateQueries({
        predicate: ({ queryKey }) => (queryKey[0] === 'admin' && queryKey[1] === id && queryKey[2] === 'hospitals')
          || ((queryKey[0] === 'doctor' || queryKey[0] === 'patient') && hospitalQueryKeys.has(String(queryKey[2]))),
      })
    },
    onSettled: () => { saving.current = false },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const draft = {
      name: fields.name.trim(),
      address: fields.address.trim(),
      contactNumber: fields.contactNumber.trim(),
      website: fields.website.trim(),
    }
    setNotice('')
    if (!draft.name || !draft.address) {
      setValidation('Enter a hospital name and address.')
      return
    }
    setValidation('')
    saving.current = true
    save.mutate({ draft, editingId: editing?.id })
  }

  function openEditor(hospital?: Hospital) {
    setEditing(hospital)
    setFields(hospital ? {
      name: hospital.name, address: hospital.address,
      contactNumber: hospital.contactNumber ?? '', website: hospital.website ?? '',
    } : blank)
    setNotice('')
    setValidation('')
    save.reset()
    nameInput.current?.focus()
  }

  const term = search.trim().toLowerCase()
  const visible = catalog.data?.filter(item => item.name.toLowerCase().includes(term) || item.address.toLowerCase().includes(term))
  return <div className="space-y-4">
    <form className={`${panelClass} space-y-4`} aria-label={editing ? 'Edit hospital' : 'Add hospital'} onSubmit={submit}>
      <h3 className="font-semibold">{editing ? 'Edit hospital' : 'Add a hospital'}</h3>
      <fieldset disabled={save.isPending} className="grid gap-3 sm:grid-cols-2">
        {inputs.map(field => <label key={field.name} className="block space-y-1 text-sm font-medium">
          {field.label} {'required' in field ? '(required)' : '(optional)'}
          <input ref={field.name === 'name' ? nameInput : undefined} className={fieldClass}
            type={'type' in field ? field.type : 'text'} required={'required' in field} maxLength={255}
            value={fields[field.name]} onChange={event => setFields({ ...fields, [field.name]: event.target.value })} />
        </label>)}
      </fieldset>
      {(validation || save.isError) && <p role="alert" className="text-sm text-destructive">
        {validation || 'Could not save the hospital. Check the details and try again.'}
      </p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={buttonVariants()} disabled={save.isPending}>
          {save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Add hospital'}
        </button>
        {editing && <button type="button" className={buttonVariants({ variant: 'secondary' })} disabled={save.isPending}
          onClick={() => openEditor()}>Cancel edit</button>}
        {notice && <p role="status" className="text-sm">{notice}</p>}
      </div>
    </form>

    <AdminReadState query={catalog} label="hospitals" />
    {catalog.isSuccess && <>
      <label className="block space-y-1 text-sm font-medium">Search hospitals
        <input type="search" className={fieldClass} placeholder="Hospital name or address" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
      {visible?.length ? <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {visible.map(hospital => <li key={hospital.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="min-w-0 space-y-1 wrap-anywhere">
            <h3 className="font-semibold">{hospital.name}</h3>
            <p className="text-sm text-muted-foreground">{hospital.address}</p>
            {hospital.contactNumber && <p className="text-sm text-muted-foreground">{hospital.contactNumber}</p>}
            {hospital.website && <p className="text-sm text-muted-foreground">{hospital.website}</p>}
          </div>
          <button type="button" className={buttonVariants({ variant: 'secondary' })} aria-label={`Edit ${hospital.name}`}
            onClick={() => openEditor(hospital)} disabled={save.isPending}>Edit</button>
        </li>)}
      </ul> : <StateMessage state="empty" title={catalog.data.length ? 'No matching hospitals' : 'No hospitals in the directory'}
        description={catalog.data.length ? 'Try another name or address.' : 'Add a hospital so doctors can use it for scheduling.'} />}
    </>}
  </div>
}
