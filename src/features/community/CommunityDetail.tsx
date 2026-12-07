import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BookOpen, CalendarDays, MessageCircle, UsersRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { joinedCommunities } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { blogDirectoryPath } from './blogs/blog-api'
import { DiscussionFeed } from './discussion/DiscussionFeed'
import { communityCreator, communityDetail, communityPath } from './community-api'

export function CommunityDetail({ accountId }: { accountId: number }) {
  const { communityId = '' } = useParams()
  const id = Number(communityId)
  const valid = /^[1-9]\d*$/.test(communityId) && Number.isSafeInteger(id)

  return (
    <>
      <Link to="/patient/communities" className={buttonVariants({ variant: 'ghost' })}>
        <ArrowLeft aria-hidden="true" /> All communities
      </Link>
      {valid ? <CommunityInfo key={id} accountId={accountId} id={id} />
        : <PatientState state="error" title="Community unavailable" description="Choose a community from the directory." />}
    </>
  )
}

function CommunityInfo({ accountId, id }: { accountId: number; id: number }) {
  const client = useQueryClient()
  const detail = useQuery(communityDetail(accountId, id))
  const group = detail.data
  const ownerId = group?.createdBy
  const creator = useQuery({
    ...communityCreator(accountId, ownerId ?? 0),
    enabled: ownerId != null && ownerId !== accountId,
  })
  const membership = joinedCommunities(accountId)
  const joined = useQuery({ ...membership, enabled: !!group })
  const isMember = joined.data?.some(community => community.id === id)
  const mayInteract = ownerId === accountId || (!joined.isError && isMember === true)
  const join = useMutation({
    mutationFn: () => apiClient.post(`/communities/${id}/join`),
    onSettled: () => client.invalidateQueries({ queryKey: membership.queryKey, exact: true }),
  })

  if (detail.isPending) return <PatientState state="loading" title="Community" description="Loading community details." />
  if (detail.isError) return <PatientState state="error" title="Community unavailable" description="This community could not be opened." retry={detail.refetch} />
  if (!group) return null

  return (
    <>
    <article className="overflow-hidden rounded-xl border border-border bg-card wrap-anywhere">
      <header className="space-y-3 bg-accent p-5 text-accent-foreground sm:p-7">
        <span className="grid size-12 place-items-center rounded-xl bg-secondary text-secondary-foreground">
          <UsersRound aria-hidden="true" className="size-6" />
        </span>
        {group.topicTag && <p className="text-sm font-semibold">{group.topicTag}</p>}
        <h1 className="text-2xl font-bold sm:text-3xl">{group.name}</h1>
        {ownerId === accountId ? <p className="text-sm">Created by you</p>
          : creator.data && <p className="text-sm">Created by {creator.data.user.username}</p>}
      </header>
      <div className="space-y-4 p-5 sm:p-7">
        <div className="flex flex-wrap gap-2">
          <Link to={blogDirectoryPath(id)} className={buttonVariants({ variant: 'secondary' })}>
            <BookOpen aria-hidden="true" /> Blogs
          </Link>
          {mayInteract && <Link to={`${communityPath(id)}/meetings`} className={buttonVariants({ variant: 'secondary' })}>
            <CalendarDays aria-hidden="true" /> Meetings
          </Link>}
          {mayInteract && <Link to={`${communityPath(id)}/chat`} className={buttonVariants({ variant: 'secondary' })}>
            <MessageCircle aria-hidden="true" /> Chat
          </Link>}
        </div>
        {group.description && <p className="max-w-prose leading-relaxed text-muted-foreground">{group.description}</p>}
        {joined.isPending ? <PatientState state="loading" title="Membership" description="Checking whether you’ve joined this community." />
          : joined.isError ? <PatientState state="error" title="Membership" description="Could not verify your membership." retry={joined.refetch} />
          : isMember ? <p role="status" className="inline-block rounded-md bg-secondary px-3 py-2 text-sm font-semibold text-secondary-foreground">Joined</p>
          : <>
            {join.isError && <p role="alert" className="text-sm text-destructive">Could not join this community. Please try again.</p>}
            <button type="button" className={buttonVariants()} disabled={join.isPending || joined.isFetching || join.isSuccess}
              onClick={() => join.mutate()}>
              {join.isPending ? 'Joining…' : join.isSuccess ? 'Membership pending confirmation' : 'Join community'}
            </button>
            {join.isSuccess && <button type="button" className={buttonVariants({ variant: 'ghost' })}
              onClick={() => void joined.refetch()}>Check membership</button>}
          </>}
      </div>
    </article>
    <DiscussionFeed accountId={accountId} communityId={id} mayInteract={mayInteract} />
    </>
  )
}
