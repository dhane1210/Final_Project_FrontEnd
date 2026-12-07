import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/client'
import { discussionWrite, reactionsQuery, reactionTypes, ownReactionQuery, type Reaction, type Target } from './discussion-api'

const label = (type: Reaction) => type[0] + type.slice(1).toLowerCase()

export function Reactions({ accountId, target, id }: { accountId: number; target: Target; id: number }) {
  const client = useQueryClient()
  const options = reactionsQuery(accountId, target, id)
  const stats = useQuery(options)
  const ownOptions = ownReactionQuery(accountId, target, id)
  const own = useQuery({ ...ownOptions, enabled: !!stats.data?.userReaction })
  const ownId = own.data?.[0]?.id
  const change = useMutation({
    mutationFn: async (type: Reaction | '') => {
      if (type) await apiClient.post('/reactions', { type, [target === 'post' ? 'postId' : 'commentId']: id }, discussionWrite)
      else if (ownId != null) await apiClient.delete(`/reactions/${ownId}`, discussionWrite)
    },
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: options.queryKey, exact: true }),
      client.invalidateQueries({ queryKey: ownOptions.queryKey, exact: true }),
    ]),
  })

  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      {stats.isPending ? <p role="status">Loading reactions…</p>
        : stats.isError ? <p role="status">Reactions unavailable. <button type="button" className="font-semibold text-primary underline"
          onClick={() => void stats.refetch()}>Retry</button></p>
        : <>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <label className="inline-flex items-center gap-2">
              <span className="sr-only">Reaction to this {target}</span>
              <select className="min-h-8 rounded-md border border-input bg-card px-2 text-sm text-foreground"
                disabled={change.isPending || stats.isFetching} value={stats.data.userReaction ?? ''}
                onChange={event => {
                  const choice = event.target.value
                  if (!choice || reactionTypes.some(type => type === choice)) change.mutate(choice as Reaction | '')
                }}>
                <option value="" disabled={!!stats.data.userReaction && (ownId == null || own.isFetching)}>{stats.data.userReaction ? 'Remove reaction' : 'React'}</option>
                {reactionTypes.map(type => <option key={type} value={type}>{label(type)}</option>)}
              </select>
            </label>
            <span>{stats.data.totalReactions} {stats.data.totalReactions === 1 ? 'reaction' : 'reactions'}</span>
            {reactionTypes.filter(type => stats.data.reactionCounts[type]).map(type => (
              <span key={type} className="rounded-md bg-secondary px-1.5 py-1 text-secondary-foreground">
                {label(type)} {stats.data.reactionCounts[type]}
              </span>
            ))}
          </div>
          {change.isPending && <p role="status">Updating reaction…</p>}
          {own.isError && stats.data.userReaction && <p role="status">Could not load your reaction for removal. <button type="button"
            className="text-primary underline" onClick={() => void own.refetch()}>Retry</button></p>}
          {change.isError && <p role="alert" className="text-destructive">Could not update your reaction.</p>}
        </>}
    </div>
  )
}
