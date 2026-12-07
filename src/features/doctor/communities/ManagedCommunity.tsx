import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BookOpen, CalendarDays, MessageCircle, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { CommunityBlogs } from '@/features/community/blogs/CommunityBlogs'
import { blogDirectoryPath, blogsQuery } from '@/features/community/blogs/blog-api'
import { communityDetail, communityDirectory, communityPath } from '@/features/community/community-api'
import { DiscussionFeed } from '@/features/community/discussion/DiscussionFeed'
import { postsQuery } from '@/features/community/discussion/discussion-api'
import { communityMeetings, joinedCommunities } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { doctorCommunities, doctorCommunityStats, doctorProfileQuery } from '../doctor-api'
import { managedDirectoryPath, managementWrite, rosterQuery } from './managed-api'

export function ManagedCommunity({ accountId, blogs = false }: { accountId: number; blogs?: boolean }) {
  const { communityId = '' } = useParams()
  const id = Number(communityId)
  return /^[1-9]\d*$/.test(communityId) && Number.isSafeInteger(id)
    ? <OwnedCommunity key={id} accountId={accountId} id={id} blogs={blogs} />
    : <>
      <DirectoryLink />
      <PatientState state="error" title="Community unavailable" description="Choose a community from your managed directory." />
    </>
}

function DirectoryLink() {
  return <Link to={managedDirectoryPath} className={buttonVariants({ variant: 'ghost' })}>
    <ArrowLeft aria-hidden="true" /> Managed communities
  </Link>
}

function OwnedCommunity({ accountId, id, blogs }: { accountId: number; id: number; blogs: boolean }) {
  const group = useQuery(communityDetail(accountId, id))

  if (group.isPending) return <><DirectoryLink /><PatientState state="loading" title="Community" description="Checking creator access." /></>
  if (group.isError || group.data.id !== id) return <><DirectoryLink /><PatientState state="error" title="Community unavailable"
    description="This community could not be opened." retry={group.refetch} /></>
  if (group.data.createdBy !== accountId) return <><DirectoryLink /><PatientState state="error" title="Management unavailable"
    description="Only the community creator can open this workspace." /></>
  if (blogs) return <CommunityBlogs accountId={accountId} workspace="doctor" />

  return (
    <>
      <DirectoryLink />
      <header className="space-y-2 rounded-xl bg-accent p-5 text-accent-foreground sm:p-6">
        <h2 className="text-2xl font-bold wrap-anywhere">{group.data.name}</h2>
        {group.data.description && <p className="max-w-prose text-sm wrap-anywhere">{group.data.description}</p>}
        {group.data.topicTag && <p className="text-sm font-semibold wrap-anywhere">{group.data.topicTag}</p>}
        <div className="flex flex-wrap gap-2">
          <Link to={blogDirectoryPath(id, 'doctor')} className={buttonVariants({ variant: 'secondary' })}>
            <BookOpen aria-hidden="true" /> Blogs
          </Link>
          <Link to={`${communityPath(id, 'doctor')}/meetings`} className={buttonVariants({ variant: 'secondary' })}>
            <CalendarDays aria-hidden="true" /> Meetings
          </Link>
          <Link to={`${communityPath(id, 'doctor')}/chat`} className={buttonVariants({ variant: 'secondary' })}>
            <MessageCircle aria-hidden="true" /> Chat
          </Link>
        </div>
      </header>
      <MemberRoster accountId={accountId} id={id} />
      <DiscussionFeed accountId={accountId} communityId={id} mayInteract />
      <DeleteCommunity accountId={accountId} id={id} name={group.data.name} />
    </>
  )
}

function MemberRoster({ accountId, id }: { accountId: number; id: number }) {
  const client = useQueryClient()
  const options = rosterQuery(accountId, id)
  const members = useQuery(options)
  const [selected, setSelected] = useState<number>()
  const remove = useMutation({
    mutationFn: (userId: number) => apiClient.delete(`/communities/${id}/members/${userId}`, managementWrite),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: options.queryKey }),
      client.invalidateQueries({ queryKey: doctorCommunityStats(accountId).queryKey }),
      client.invalidateQueries({ queryKey: joinedCommunities(accountId).queryKey }),
    ]),
  })
  const roles = { USER: 'Patient', DOCTOR: 'Doctor', ADMIN: 'Administrator' }

  return (
    <section aria-labelledby="member-roster" className="space-y-3">
      <h2 id="member-roster" className="flex items-center gap-2 text-lg font-bold">
        <UsersRound aria-hidden="true" className="size-5 text-primary" /> Member roster
      </h2>
      {members.isPending ? <PatientState state="loading" title="Member roster" description="Loading authorized membership records." />
        : members.isError ? <PatientState state="error" title="Member roster" description="The roster could not be loaded." retry={members.refetch} />
        : members.data.length === 0 ? <PatientState state="empty" title="No members yet" description="Members will appear here after they join." />
        : <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {members.data.map(member => (
            <li key={member.id} className="space-y-2 p-4 wrap-anywhere">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{member.username}</p>
                  <p className="text-xs text-muted-foreground">{roles[member.role]}</p>
                </div>
                {selected !== member.id && <button type="button" disabled={remove.isPending} className={buttonVariants({ variant: 'ghost' })}
                  aria-label={`Remove ${member.username}`} onClick={() => { remove.reset(); setSelected(member.id) }}>Remove member</button>}
              </div>
              {selected === member.id && <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
                <p>Remove {member.username} from this community?</p>
                {remove.isError && <p role="alert" className="text-destructive">Could not remove this member.</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={buttonVariants()} disabled={remove.isPending}
                    onClick={() => remove.mutate(member.id, { onSuccess: () => setSelected(undefined) })}>
                    {remove.isPending ? 'Removing…' : 'Confirm member removal'}
                  </button>
                  <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
                    onClick={() => setSelected(undefined)}>Cancel</button>
                </div>
              </div>}
            </li>
          ))}
        </ul>}
    </section>
  )
}

function DeleteCommunity({ accountId, id, name }: { accountId: number; id: number; name: string }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const remove = useMutation({
    mutationFn: () => apiClient.delete(`/communities/${id}`, managementWrite),
    onSuccess: async () => {
      // Drop the deleted record and its community-specific cache entries.
      for (const query of [communityDetail(accountId, id), rosterQuery(accountId, id), postsQuery(accountId, id),
        blogsQuery(accountId, id), communityMeetings(accountId, id)]) {
        client.removeQueries({ queryKey: query.queryKey, exact: true })
      }
      await Promise.all([
        client.invalidateQueries({ queryKey: doctorCommunities(accountId).queryKey }),
        client.invalidateQueries({ queryKey: doctorCommunityStats(accountId).queryKey }),
        client.invalidateQueries({ queryKey: doctorProfileQuery(accountId).queryKey }),
        client.invalidateQueries({ queryKey: communityDirectory(accountId).queryKey }),
        client.invalidateQueries({ queryKey: joinedCommunities(accountId).queryKey }),
      ])
    },
  })
  return (
    <section aria-labelledby="delete-community" className="space-y-3 rounded-xl border border-border bg-card p-5">
      <h2 id="delete-community" className="font-bold">Delete community</h2>
      <p className="text-sm text-muted-foreground">Spring may block deletion when memberships or content still reference this community.</p>
      {!confirm ? <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={() => setConfirm(true)}>Delete community</button>
        : <>
          <p className="text-sm">Permanently delete {name}?</p>
          {remove.isError && <p role="alert" className="text-sm text-destructive">Could not delete this community. Spring may still have records linked to it.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonVariants()} disabled={remove.isPending}
              onClick={() => remove.mutate(undefined, { onSuccess: () => navigate(managedDirectoryPath, { replace: true }) })}>
              {remove.isPending ? 'Deleting…' : 'Confirm community deletion'}
            </button>
            <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
              onClick={() => { setConfirm(false); remove.reset() }}>Cancel</button>
          </div>
        </>}
    </section>
  )
}
