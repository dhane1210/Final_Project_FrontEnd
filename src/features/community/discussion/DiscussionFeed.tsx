import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageCircle, PenLine, UserRound } from 'lucide-react'
import { useState } from 'react'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { displayTime } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { AnalysisPanel } from '../analysis/AnalysisPanel'
import { savedAnalysis } from '../analysis/analysis-api'
import { CommentThread } from './CommentThread'
import { discussionWrite, postsQuery, type Post } from './discussion-api'
import { PostComposer } from './PostComposer'
import { PostImage } from './PostImage'
import { Reactions } from './Reactions'

function PostCard({ post, accountId, communityId, mayInteract, mayManage, mayAnalyze }: {
  post: Post; accountId: number; communityId: number; mayInteract: boolean; mayManage: boolean; mayAnalyze: boolean
}) {
  const [thread, setThread] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const client = useQueryClient()
  const refresh = () => client.invalidateQueries({ queryKey: postsQuery(accountId, communityId).queryKey, exact: true })
  const remove = useMutation({ mutationFn: () => apiClient.delete(`/posts/${post.id}`, discussionWrite), onSuccess: refresh })

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
            <UserRound aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold wrap-anywhere">{post.authorName ?? 'Community member'}</p>
            <time dateTime={post.createdAt} className="text-xs text-muted-foreground">{displayTime(post.createdAt)}</time>
          </div>
        </div>
        {mayManage && !editing && !confirmDelete && <div className="flex flex-wrap gap-1">
          <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={() => setEditing(true)}>Edit post</button>
          <button type="button" className="rounded-md px-3 py-2 text-sm font-medium text-destructive underline"
            onClick={() => setConfirmDelete(true)}>Delete post</button>
        </div>}
      </header>
      <div className="space-y-2">
        <h3 className="text-lg font-bold wrap-anywhere">{post.title}</h3>
        <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{post.body}</p>
        {post.imageUrl && (mayInteract
          ? <PostImage key={post.imageUrl} accountId={accountId} path={post.imageUrl} />
          : <p className="text-sm text-muted-foreground">Join to view the attachment.</p>)}
      </div>
      {editing && mayManage && <PostComposer communityId={communityId} post={post}
        onSaved={() => { setEditing(false); void refresh() }} onCancel={() => setEditing(false)} />}
      {confirmDelete && mayManage && <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
        <p>Delete this post permanently?</p>
        {remove.isError && <p role="alert" className="text-destructive">Could not delete this post. Spring may prevent deletion when comments or reactions still reference it.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonVariants()} disabled={remove.isPending}
            onClick={() => remove.mutate()}>{remove.isPending ? 'Deleting…' : 'Confirm post deletion'}</button>
          <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
            onClick={() => { setConfirmDelete(false); remove.reset() }}>Cancel</button>
        </div>
      </div>}
      {mayInteract && <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Reactions accountId={accountId} target="post" id={post.id} />
        <button type="button" className={buttonVariants({ variant: 'ghost' })} aria-expanded={thread}
          onClick={() => setThread(!thread)}>
          <MessageCircle aria-hidden="true" /> {thread ? 'Hide comments' : 'Comments'}
        </button>
      </div>}
      {mayAnalyze && <AnalysisPanel accountId={accountId} communityId={communityId} contentType="POST" sourceId={post.id} />}
      {thread && mayInteract && <CommentThread accountId={accountId} postId={post.id} />}
    </article>
  )
}

export function DiscussionFeed({ accountId, communityId, mayInteract }: {
  accountId: number; communityId: number; mayInteract: boolean
}) {
  const client = useQueryClient()
  const options = postsQuery(accountId, communityId)
  const posts = useQuery(options)
  const ownershipKey = ['patient', accountId, 'anonymous-posts']
  const ownership = useQuery({ queryKey: ownershipKey, queryFn: (): number[] => [], enabled: false, gcTime: Infinity })
  const [composing, setComposing] = useState(false)
  const sortedPosts = [...(posts.data ?? [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const analyses = useQuery({
    ...savedAnalysis(accountId, communityId),
    enabled: mayInteract && sortedPosts.some(post => post.anonymous && !ownership.data?.includes(post.id)),
  })
  const analyzedPosts = new Set(analyses.data?.filter(item => item.contentType === 'POST').map(item => item.sourceId))
  return (
    <section aria-labelledby="discussion-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="discussion-heading" className="text-xl font-bold">Community discussion</h2>
        {mayInteract && !composing && <button type="button" className={buttonVariants()} onClick={() => setComposing(true)}>
          <PenLine aria-hidden="true" /> Write a post
        </button>}
      </div>
      {composing && mayInteract && <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <PostComposer communityId={communityId} onCancel={() => setComposing(false)} onSaved={post => {
          if (post.anonymous) client.setQueryData<number[]>(ownershipKey, ids => [...(ids ?? []), post.id])
          setComposing(false)
          void client.invalidateQueries({ queryKey: options.queryKey, exact: true })
        }} />
      </div>}
      {posts.isPending ? <PatientState state="loading" title="Discussion" description="Loading community posts." />
        : posts.isError ? <PatientState state="error" title="Discussion" description="Could not load posts." retry={posts.refetch} />
        : sortedPosts.length ? <ul className="space-y-3">
          {sortedPosts.map(post => {
            const mayManage = mayInteract && (post.anonymous ? !!ownership.data?.includes(post.id) : post.authorId === accountId)
            const mayAnalyze = mayManage || (mayInteract && post.anonymous && analyzedPosts.has(post.id))
            return <li key={post.id}><PostCard post={post} accountId={accountId} communityId={communityId}
              mayInteract={mayInteract} mayManage={mayManage} mayAnalyze={mayAnalyze} /></li>
          })}
        </ul> : <PatientState state="empty" title="No posts yet" description="This community’s discussions will appear here." />}
    </section>
  )
}
