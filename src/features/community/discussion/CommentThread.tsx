import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { displayTime } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { BodyField } from './BodyField'
import { bodyLimit, byteCount, commentsQuery, discussionWrite, type Comment } from './discussion-api'
import { Reactions } from './Reactions'

function CommentForm({ accountId, postId, parentId, onSaved }: {
  accountId: number; postId: number; parentId?: number; onSaved?: () => void
}) {
  const [body, setBody] = useState('')
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: async () => {
      if (parentId == null) await apiClient.post('/comments', { body, postId }, discussionWrite)
      else await apiClient.post(`/comments/${parentId}/reply`, { body }, discussionWrite)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: commentsQuery(accountId, postId).queryKey, exact: true }),
  })
  const disabled = save.isPending || !body.trim() || byteCount(body) > bodyLimit
  return (
    <form className="space-y-2" onSubmit={event => {
      event.preventDefault()
      if (disabled) return
      save.mutate(undefined, { onSuccess: () => { setBody(''); onSaved?.() } })
    }}>
      <BodyField label={parentId == null ? 'Write a comment' : 'Write a reply'} value={body}
        onChange={setBody} disabled={save.isPending} />
      {save.isError && <p role="alert" className="text-sm text-destructive">Could not send your message. Your draft is still here.</p>}
      <button className={buttonVariants({ variant: 'secondary' })} disabled={disabled}>
        {save.isPending ? 'Sending…' : parentId == null ? 'Post comment' : 'Post reply'}
      </button>
    </form>
  )
}

function CommentItem({ accountId, postId, comment, depth = 0 }: {
  accountId: number; postId: number; comment: Comment; depth?: number
}) {
  const [reply, setReply] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: () => apiClient.delete(`/comments/${comment.id}`, discussionWrite),
    onSuccess: () => client.invalidateQueries({ queryKey: commentsQuery(accountId, postId).queryKey, exact: true }),
  })
  return (
    <li className="min-w-0 space-y-2">
      <div className="space-y-2 rounded-md bg-muted p-3">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="text-sm font-semibold">{comment.authorName ?? 'Community member'}</p>
          <time className="text-xs text-muted-foreground" dateTime={comment.createdAt}>{displayTime(comment.createdAt)}</time>
        </div>
        <p className="text-sm whitespace-pre-wrap wrap-anywhere">{comment.body}</p>
        <Reactions accountId={accountId} target="comment" id={comment.id} />
        <div className="flex flex-wrap gap-3 text-sm">
          <button type="button" aria-expanded={reply} className="font-semibold text-primary underline"
            onClick={() => setReply(!reply)}>Reply</button>
          {comment.authorId === accountId && !confirm && <button type="button" className="text-destructive underline"
            onClick={() => setConfirm(true)}>Delete comment</button>}
        </div>
        {confirm && <div className="space-y-2 text-sm">
          <p>Delete this comment? Replies under it will also disappear from the thread.</p>
          {remove.isError && <p role="alert" className="text-destructive">Could not delete this comment.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonVariants()} disabled={remove.isPending}
              onClick={() => remove.mutate()}>{remove.isPending ? 'Deleting…' : 'Confirm comment deletion'}</button>
            <button type="button" className={buttonVariants({ variant: 'ghost' })} disabled={remove.isPending}
              onClick={() => { setConfirm(false); remove.reset() }}>Cancel</button>
          </div>
        </div>}
        {reply && <CommentForm accountId={accountId} postId={postId} parentId={comment.id} onSaved={() => setReply(false)} />}
      </div>
      {!!comment.replies?.length && <ul className={depth < 2 ? 'space-y-2 border-l border-border pl-2 sm:pl-4' : 'space-y-2'}>
        {comment.replies.map(item => <CommentItem key={item.id} accountId={accountId} postId={postId} comment={item} depth={depth + 1} />)}
      </ul>}
    </li>
  )
}

export function CommentThread({ accountId, postId }: { accountId: number; postId: number }) {
  const thread = useQuery(commentsQuery(accountId, postId))
  return (
    <section aria-label="Comment thread" className="space-y-3 border-t border-border pt-3">
      {thread.isPending ? <PatientState state="loading" title="Comments" description="Opening the discussion." />
        : thread.isError ? <PatientState state="error" title="Comments" description="Could not load this thread." retry={thread.refetch} />
        : <>
          {thread.data.length ? <ul className="space-y-2">
            {thread.data.map(comment => <CommentItem key={comment.id} accountId={accountId} postId={postId} comment={comment} />)}
          </ul> : <p className="text-sm text-muted-foreground">No comments yet.</p>}
          <CommentForm accountId={accountId} postId={postId} />
        </>}
    </section>
  )
}
