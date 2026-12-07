import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { buttonVariants } from '@/shared/ui/button-variants'
import { imageQuery } from './discussion-api'

export function PostImage({ accountId, path }: { accountId: number; path: string }) {
  const image = useQuery(imageQuery(accountId, path))
  const [preview, setPreview] = useState<{ blob: Blob; url: string }>()
  useEffect(() => {
    if (!image.data) return
    const url = URL.createObjectURL(image.data)
    setPreview({ blob: image.data, url })
    return () => URL.revokeObjectURL(url)
  }, [image.data])

  if (image.isError) return <div className="flex flex-wrap items-center gap-2 text-sm">
    <p role="status">Attachment unavailable.</p>
    <button type="button" className={buttonVariants({ variant: 'ghost' })} onClick={() => void image.refetch()}>Retry image</button>
  </div>
  if (!preview || preview.blob !== image.data) return <p role="status" className="text-sm text-muted-foreground">Loading attachment…</p>
  return <img src={preview.url} alt="Image attached to this post" className="max-h-96 rounded-md bg-muted object-contain" />
}
