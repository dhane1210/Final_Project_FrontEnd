import { CommunityLayout } from '@/app/layouts/CommunityLayout'
import { StateMessage } from '@/shared/ui/StateMessage'
import { DiscussionCard } from '@/shared/ui/DiscussionCard'

const items = [
  { label: 'Community feed', to: '/preview/community' },
  { label: 'Home', to: '/' },
]

export function CommunityPreview() {
  return (
    <CommunityLayout items={items} sidebar={
      <div className="space-y-4">
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="font-bold">Explore groups</h2>
          <ul className="space-y-3 text-sm">
            <li className="rounded-md bg-accent p-3 text-accent-foreground">
              <p className="font-semibold">The Quiet Corner</p>
              <p>Small moments of calm</p>
            </li>
            <li className="rounded-md bg-secondary p-3 text-secondary-foreground">
              <p className="font-semibold">Study & Recharge</p>
              <p>Support for student life</p>
            </li>
          </ul>
        </section>
        <StateMessage state="empty" title="No saved groups" description="Saved groups would appear here." />
      </div>
    }>
      <header className="space-y-1 rounded-xl bg-accent p-5 text-accent-foreground">
        <h1 className="text-2xl font-bold sm:text-3xl">Community feed</h1>
        <p className="text-sm">Fictional conversations from the Mindful community.</p>
      </header>
      <DiscussionCard author="Maya R." initials="MR" group="The Quiet Corner" title="What helps you reset after a busy day?"
        text="I’ve been taking a short walk before opening my laptop again. What small rituals work for you?" replies={8} />
      <DiscussionCard author="Alex P." initials="AP" group="Study & Recharge" title="Making room for breaks during exam week"
        text="I started putting breaks on my study schedule. It’s easier to step away when there’s already a spot for it." replies={5} />
    </CommunityLayout>
  )
}
