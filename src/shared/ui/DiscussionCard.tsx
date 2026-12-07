import { MessageCircle } from 'lucide-react'

export function DiscussionCard({ author, initials, group, title, text, replies }: {
  author: string
  initials: string
  group: string
  title: string
  text: string
  replies: number
}) {
  return (
    <article className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">{initials}</span>
        <div className="text-sm">
          <p className="font-semibold">{author}</p>
          <p className="text-muted-foreground">{group}</p>
        </div>
      </div>
      <div className="space-y-1">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
      <p className="flex items-center gap-2 border-t border-border pt-3 text-sm text-muted-foreground">
        <MessageCircle aria-hidden="true" className="size-4" /> {replies} replies
      </p>
    </article>
  )
}
