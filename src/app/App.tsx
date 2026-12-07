import { HeartHandshake } from 'lucide-react'
import { Link, Route, Routes } from 'react-router-dom'
import { Home } from '@/features/home/Home'
import { buttonVariants } from '@/shared/ui/button-variants'

export function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b">
        <nav aria-label="Main navigation" className="mx-auto max-w-5xl px-4 py-3">
          <Link to="/" className={buttonVariants({ variant: 'ghost' })}>
            <HeartHandshake aria-hidden="true" />
            Mindful
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="*"
            element={
              <div className="space-y-4">
                <h1 className="text-2xl font-semibold">Page not found</h1>
                <Link to="/" className={buttonVariants()}>Back to home</Link>
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="border-t px-4 py-4 text-center text-sm">
        Mindful · University portfolio project
      </footer>
    </div>
  )
}
