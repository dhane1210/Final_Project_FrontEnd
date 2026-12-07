import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { useId, useState, type FormEvent } from 'react'
import { apiClient } from '@/shared/api/client'
import { buttonVariants } from '@/shared/ui/button-variants'
import { BodyField } from './BodyField'
import { bodyLimit, byteCount, discussionWrite, imageLimit, postFormData, postSchema, type Post } from './discussion-api'

export function PostComposer({ communityId, post, onSaved, onCancel }: {
  communityId: number
  post?: Post
  onSaved: (post: Post) => void
  onCancel?: () => void
}) {
  const id = useId()
  const [title, setTitle] = useState(post?.title ?? '')
  const [body, setBody] = useState(post?.body ?? '')
  const [anonymous, setAnonymous] = useState(post?.anonymous ?? false)
  const [image, setImage] = useState<File>()
  const [imageError, setImageError] = useState('')
  const save = useMutation({
    mutationFn: async () => {
      const fields = { title: title.trim(), body, anonymous }
      const { data } = post
        ? await apiClient.put(`/posts/${post.id}`, postFormData(fields, image), discussionWrite)
        : await apiClient.post('/posts', postFormData({ ...fields, communityId }, image), discussionWrite)
      return postSchema.parse(data)
    },
  })
  const blocked = save.isPending || !title.trim() || !body.trim() || byteCount(body) > bodyLimit || !!imageError
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked) return
    const form = event.currentTarget
    save.mutate(undefined, { onSuccess: result => {
      if (!post) {
        form.reset()
        setTitle('')
        setBody('')
        setAnonymous(false)
        setImage(undefined)
      }
      onSaved(result)
    } })
  }

  const status = axios.isAxiosError(save.error) ? save.error.response?.status : undefined
  return (
    <form onSubmit={submit} aria-label={post ? 'Edit post' : 'Write a post'} className="space-y-3">
      <fieldset disabled={save.isPending} className="space-y-3">
        <label className="block space-y-1 text-sm font-semibold">
          <span>Title</span>
          <input required maxLength={120} value={title} onChange={event => setTitle(event.target.value)}
            className="block w-full rounded-md border border-input bg-background px-3 py-2 font-normal" />
        </label>
        <BodyField label="Post body" value={body} onChange={setBody} disabled={save.isPending} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          <label className="inline-flex items-center gap-2 font-medium" htmlFor={id}>
            {post?.imageUrl ? 'Replace image' : 'Attach an image'}
          </label>
          <input id={id} type="file" accept="image/png,image/jpeg" aria-describedby={`${id}-help`}
            className="min-w-0 max-w-full text-sm file:mr-2 file:rounded-md file:bg-secondary file:px-2 file:py-1 file:text-secondary-foreground"
            onChange={event => {
              const file = event.target.files?.[0]
              setImage(file)
              setImageError(!file ? '' : !['image/png', 'image/jpeg'].includes(file.type)
                ? 'Choose a JPEG or PNG image.' : file.size > imageLimit ? 'Choose an image no larger than 5 MiB.' : '')
            }} />
          {!post && <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={anonymous} onChange={event => setAnonymous(event.target.checked)} />
            Post anonymously
          </label>}
        </div>
        <p id={`${id}-help`} className="text-xs text-muted-foreground">JPEG or PNG, up to 5 MiB.{post?.imageUrl ? ' Leave blank to keep the current image.' : ''}</p>
        {imageError && <p role="alert" className="text-sm text-destructive">{imageError}</p>}
        {save.isError && <p role="alert" className="text-sm text-destructive">
          {status === 413 ? 'The attachment is too large.' : status === 415 ? 'Spring could not read that image format.'
            : 'Could not save this post. Your draft is still here.'}
        </p>}
        <div className="flex gap-2">
          <button className={buttonVariants()} disabled={blocked}>
            {save.isPending ? 'Saving…' : post ? 'Save changes' : 'Publish post'}
          </button>
          {onCancel && <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={onCancel}>Cancel edit</button>}
        </div>
      </fieldset>
    </form>
  )
}
