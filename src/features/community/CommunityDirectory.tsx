import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Search, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PatientState } from '@/features/patient/PatientState'
import { communityDirectory, communityPath } from './community-api'

export function CommunityDirectory({ accountId }: { accountId: number }) {
  const directory = useQuery(communityDirectory(accountId))
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('')
  const groups = directory.data ?? []
  const topics = [...new Set(groups.flatMap(group => group.topicTag ? [group.topicTag] : []))].sort()
  const term = search.trim().toLowerCase()
  const matches = groups.filter(group =>
    group.name.toLowerCase().includes(term) && (!topic || group.topicTag === topic))

  return (
    <>
      <header className="space-y-2 rounded-xl bg-accent p-5 text-accent-foreground sm:p-7">
        <UsersRound aria-hidden="true" className="size-6 text-primary" />
        <h1 className="text-2xl font-bold sm:text-3xl">Explore communities</h1>
        <p className="text-sm">Find a group that shares your interests and experiences.</p>
      </header>
      {directory.isPending ? <PatientState state="loading" title="Communities" description="Loading the directory." />
        : directory.isError ? <PatientState state="error" title="Communities" description="The directory could not be loaded." retry={directory.refetch} />
        : groups.length === 0 ? <PatientState state="empty" title="No communities yet" description="Communities will appear here when they are available." />
        : <>
          <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[2fr_1fr]">
            <label className="min-w-0 space-y-1 text-sm font-semibold">
              <span>Search communities</span>
              <span className="relative block">
                <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                <input type="search" value={search} onChange={event => setSearch(event.target.value)}
                  placeholder="Search by name" className="min-h-10 w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 font-normal" />
              </span>
            </label>
            <label className="min-w-0 space-y-1 text-sm font-semibold">
              <span>Topic</span>
              <select value={topic} onChange={event => setTopic(event.target.value)}
                className="min-h-10 w-full rounded-md border border-input bg-background px-2 font-normal">
                <option value="">All topics</option>
                {topics.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
          </div>
          {matches.length === 0
            ? <PatientState state="empty" title="No matching communities" description="Try a different name or topic." />
            : <ul className="grid gap-4 sm:grid-cols-2">
              {matches.map(group => (
                <li key={group.id} className="min-w-0">
                  <Link to={communityPath(group.id)} className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 wrap-anywhere hover:border-primary">
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                        <UsersRound aria-hidden="true" className="size-5" />
                      </span>
                      <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
                    </div>
                    <h2 className="text-lg font-bold group-hover:text-primary">{group.name}</h2>
                    {group.description && <p className="text-sm leading-relaxed text-muted-foreground">{group.description}</p>}
                    {group.topicTag && <span className="mt-auto self-start rounded-md bg-accent px-2 py-1 text-xs font-semibold text-accent-foreground">{group.topicTag}</span>}
                  </Link>
                </li>
              ))}
            </ul>}
        </>}
    </>
  )
}
