import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DiscussionCard } from '@/shared/ui/DiscussionCard'
import { buttonVariants } from '@/shared/ui/button-variants'

export function Home() {
  return (
    <div className="grid items-center gap-5 lg:grid-cols-[1.15fr_1fr]">
      <section className="space-y-5 rounded-xl bg-accent p-6 text-accent-foreground sm:p-8">
        <h1 className="max-w-lg text-3xl leading-tight font-bold sm:text-4xl">
          Find your people. Make room for wellbeing.
        </h1>
        <p className="max-w-prose leading-relaxed">
          Mindful brings supportive groups and everyday conversations together with tools for the professionals who guide them.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/preview/community" className={buttonVariants()}>
            Explore community <ArrowRight aria-hidden="true" />
          </Link>
          <Link to="/preview/professional" className={buttonVariants({ variant: 'secondary' })}>
            Professional preview
          </Link>
        </div>
      </section>
      <section aria-labelledby="sample-discussion" className="space-y-2">
        <h2 id="sample-discussion" className="text-sm font-semibold text-muted-foreground">Sample discussion</h2>
        <DiscussionCard author="Maya R." initials="MR" group="The Quiet Corner" title="What helps you reset after a busy day?"
          text="I’ve been taking a short walk before opening my laptop again. What small rituals work for you?" replies={8} />
      </section>
    </div>
  )
}
