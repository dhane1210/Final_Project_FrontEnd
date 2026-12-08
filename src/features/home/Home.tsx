import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { landingFor, useAuth } from '@/features/auth/auth'
import { buttonVariants } from '@/shared/ui/button-variants'

export function Home() {
  const { account } = useAuth()

  return (
    <section className="space-y-5 rounded-xl bg-accent p-6 text-accent-foreground sm:p-8">
      <h1 className="max-w-lg text-3xl leading-tight font-bold sm:text-4xl">
        Find your people. Make room for wellbeing.
      </h1>
      <p className="max-w-prose leading-relaxed">
        Mindful brings supportive groups and everyday conversations together with tools for the professionals who guide them.
      </p>
      <div className="flex flex-wrap gap-2">
        {account ? <Link to={landingFor(account.role)} className={buttonVariants()}>
          Open my workspace <ArrowRight aria-hidden="true" />
        </Link> : <>
          <Link to="/register" className={buttonVariants()}>Create an account <ArrowRight aria-hidden="true" /></Link>
          <Link to="/login" className={buttonVariants({ variant: 'secondary' })}>Sign in</Link>
        </>}
      </div>
    </section>
  )
}
