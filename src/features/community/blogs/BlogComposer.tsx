import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { buttonVariants } from '@/shared/ui/button-variants'
import { BodyField } from '../discussion/BodyField'
import { bodyLimit, byteCount } from '../discussion/discussion-api'
import { publishBlog } from './blog-api'

export function BlogComposer({ communityId, onPublished, onCancel }: {
  communityId: number
  onPublished: (id: number) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const publish = useMutation({ mutationFn: publishBlog })
  const blocked = publish.isPending || !title.trim() || title.length > 200 || !content.trim() || byteCount(content) > bodyLimit

  return (
    <form aria-label="Write an article" className="space-y-4 rounded-xl border border-border bg-card p-5"
      onSubmit={event => {
        event.preventDefault()
        if (blocked) return
        publish.mutate({ title: title.trim(), content, communityId, anonymous }, {
          onSuccess: ({ id }) => onPublished(id),
        })
      }}>
      <h2 className="text-lg font-bold">Write an article</h2>
      <fieldset disabled={publish.isPending} className="space-y-3">
        <label className="block space-y-1 text-sm font-semibold">
          <span>Article title</span>
          <input required maxLength={200} value={title} onChange={event => setTitle(event.target.value)}
            className="block w-full rounded-md border border-input bg-background px-3 py-2 font-normal" />
        </label>
        <BodyField label="Article content" value={content} onChange={setContent} disabled={publish.isPending} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={anonymous} onChange={event => setAnonymous(event.target.checked)} />
          Publish anonymously
        </label>
        {publish.isError && <p role="alert" className="text-sm text-destructive">Could not publish this article. Your draft is still here.</p>}
        <div className="flex flex-wrap gap-2">
          <button className={buttonVariants()} disabled={blocked}>{publish.isPending ? 'Publishing…' : 'Publish article'}</button>
          <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={onCancel}>Cancel</button>
        </div>
      </fieldset>
    </form>
  )
}
