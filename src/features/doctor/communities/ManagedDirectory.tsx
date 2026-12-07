import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Plus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { communityDirectory } from '@/features/community/community-api'
import { PatientState } from '@/features/patient/PatientState'
import { doctorCommunities, doctorCommunityStats, doctorProfileQuery } from '../doctor-api'
import { managementWrite, managedCommunityPath } from './managed-api'

export function ManagedDirectory({ accountId }: { accountId: number }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const communities = useQuery(doctorCommunities(accountId))
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [topicTag, setTopicTag] = useState('')
  const create = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/communities', {
        name: name.trim(), description: description.trim(), topicTag: topicTag.trim(),
      }, managementWrite)
      return z.object({ id: z.number().int().positive() }).parse(response.data)
    },
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: doctorCommunities(accountId).queryKey }),
      client.invalidateQueries({ queryKey: doctorCommunityStats(accountId).queryKey }),
      client.invalidateQueries({ queryKey: doctorProfileQuery(accountId).queryKey }),
      client.invalidateQueries({ queryKey: communityDirectory(accountId).queryKey }),
    ]),
  })
  const input = 'block w-full rounded-md border border-input bg-background px-3 py-2 font-normal'

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <p className="max-w-prose text-sm text-muted-foreground">Open a community you created to review its members and discussions.</p>
        {!creating && <button type="button" className={buttonVariants()} onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" /> Create community
        </button>}
      </header>
      {creating && <form aria-label="Create community" className="space-y-4 rounded-xl border border-border bg-card p-5"
        onSubmit={event => {
          event.preventDefault()
          if (!name.trim() || create.isPending) return
          create.mutate(undefined, { onSuccess: ({ id }) => navigate(managedCommunityPath(id)) })
        }}>
        <h2 className="text-lg font-bold">New community</h2>
        <fieldset disabled={create.isPending} className="space-y-4">
          <label className="block space-y-1 text-sm font-semibold">
            <span>Community name</span>
            <input required maxLength={80} value={name} onChange={event => setName(event.target.value)} className={input} />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            <span>Description</span>
            <textarea maxLength={500} rows={3} value={description} onChange={event => setDescription(event.target.value)} className={input} />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            <span>Topic tag</span>
            <input maxLength={50} value={topicTag} onChange={event => setTopicTag(event.target.value)} className={input} />
          </label>
          {create.isError && <p role="alert" className="text-sm text-destructive">Could not create the community. Check whether the name is already in use. Your draft is still here.</p>}
          <div className="flex flex-wrap gap-2">
            <button className={buttonVariants()} disabled={!name.trim() || create.isPending}>
              {create.isPending ? 'Creating…' : 'Create community'}
            </button>
            <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={() => setCreating(false)}>Cancel</button>
          </div>
        </fieldset>
      </form>}
      {communities.isPending ? <PatientState state="loading" title="Communities" description="Loading the communities you created." />
        : communities.isError ? <PatientState state="error" title="Communities" description="Your communities could not be loaded." retry={communities.refetch} />
        : communities.data.length === 0 ? <PatientState state="empty" title="No managed communities" description="Communities you create will appear here." />
        : <ul className="grid gap-3 lg:grid-cols-2">
          {communities.data.map(community => <li key={community.id} className="min-w-0">
            <Link to={managedCommunityPath(community.id)}
              className="group block h-full space-y-3 rounded-xl border border-border bg-card p-5 wrap-anywhere hover:border-primary">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                  <UsersRound className="size-4" aria-hidden="true" />
                </span>
                <h2 className="min-w-0 flex-1 pt-1 font-bold group-hover:text-primary">{community.name}</h2>
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
              </div>
              {community.description && <p className="text-sm leading-relaxed text-muted-foreground">{community.description}</p>}
              {community.topicTag && <span className="inline-block rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground">{community.topicTag}</span>}
            </Link>
          </li>)}
        </ul>}
    </>
  )
}
