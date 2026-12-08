import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate, Outlet } from 'react-router-dom'
import { ProfessionalLayout } from '@/app/layouts/ProfessionalLayout'
import { landingFor, useAuth } from '@/features/auth/auth'
import { SessionCheck } from '@/features/auth/SessionCheck'
import { buttonVariants } from '@/shared/ui/button-variants'
import { StateMessage } from '@/shared/ui/StateMessage'
import { adminAccounts, adminCommunities, adminProfile } from './admin-api'
import { HospitalDirectory } from './HospitalDirectory'
import { PendingApprovals } from './PendingApprovals'
import { fieldClass, joined, panelClass } from './admin-display'
import { AdminReadState } from './admin-ui'

const items = [
  { label: 'Overview', to: '/admin' },
  { label: 'Doctor approvals', to: '/admin/approvals' },
  { label: 'Accounts', to: '/admin/accounts' },
  { label: 'Hospitals', to: '/admin/hospitals' },
  { label: 'Communities', to: '/admin/communities' },
  { label: 'Profile', to: '/admin/profile' },
]

const headings = {
  overview: 'Administrator workspace',
  approvals: 'Doctor approvals',
  accounts: 'Registered accounts',
  hospitals: 'Hospital directory',
  communities: 'Community directory',
  profile: 'Administrator profile',
}
type Page = keyof typeof headings

function AccountDirectory({ id }: { id: number }) {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const query = useQuery(adminAccounts(id))
  if (query.isPending || query.isError) return <AdminReadState query={query} label="accounts" />
  const term = search.trim().toLowerCase()
  const rows = query.data.filter(user => (!role || user.role === role) && (!status || user.status === status)
    && (user.username.toLowerCase().includes(term) || user.email.toLowerCase().includes(term)))
  return <div className="space-y-4">
    <div className={`${panelClass} grid gap-3 sm:grid-cols-[2fr_1fr_1fr]`}>
      <label className="space-y-1 text-sm font-medium">Search accounts
        <input className={fieldClass} type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name or email" />
      </label>
      <label className="space-y-1 text-sm font-medium">Role
        <select className={fieldClass} value={role} onChange={e => setRole(e.target.value)}>
          <option value="">All roles</option><option value="USER">Patient</option><option value="DOCTOR">Doctor</option>
        </select>
      </label>
      <label className="space-y-1 text-sm font-medium">Status
        <select className={fieldClass} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="PENDING">Pending</option><option value="ACTIVE">Active</option>
          <option value="REJECTED">Rejected</option><option value="SUSPENDED">Suspended</option>
        </select>
      </label>
    </div>
    {rows.length ? <ul className="divide-y divide-border rounded-xl border border-border bg-card">
      {rows.map(user => <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 wrap-anywhere"><p className="font-semibold">{user.username}</p><p className="text-sm text-muted-foreground">{user.email}</p></div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{user.role === 'USER' ? 'Patient' : 'Doctor'}</span>
          <span className="rounded-md bg-secondary px-2 py-1 capitalize text-secondary-foreground">{user.status.toLowerCase()}</span>
          <time className="text-muted-foreground" dateTime={user.createdAt}>{joined(user.createdAt)}</time>
        </div>
      </li>)}
    </ul> : <StateMessage state="empty" title={query.data.length ? 'No matching accounts' : 'No registered accounts'} description={query.data.length ? 'Try another search or filter.' : 'Patient and doctor accounts will appear here.'} />}
  </div>
}

function CommunityDirectory({ id }: { id: number }) {
  const [search, setSearch] = useState('')
  const query = useQuery(adminCommunities(id))
  if (query.isPending || query.isError) return <AdminReadState query={query} label="communities" />
  const term = search.trim().toLowerCase()
  const rows = query.data.filter(item => item.name.toLowerCase().includes(term) || item.topicTag?.toLowerCase().includes(term))
  return <div className="space-y-4">
    <label className="block space-y-1 text-sm font-medium">Search communities
      <input className={fieldClass} type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Community name or topic" />
    </label>
    {rows.length ? <ul className="grid gap-3 sm:grid-cols-2">
      {rows.map(item => <li key={item.id} className={`${panelClass} space-y-2 wrap-anywhere`}>
        <h2 className="text-lg font-semibold">{item.name}</h2>
        {item.topicTag && <p className="text-sm font-medium text-primary">{item.topicTag}</p>}
        {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
      </li>)}
    </ul> : <StateMessage state="empty" title={query.data.length ? 'No matching communities' : 'No communities'} description={query.data.length ? 'Try another name or topic.' : 'Communities will appear here after they are created.'} />}
  </div>
}

function Overview({ id, username }: { id: number; username: string }) {
  const accounts = useQuery(adminAccounts(id))
  const communities = useQuery(adminCommunities(id))
  return <div className="space-y-4">
    <section className="rounded-xl bg-accent p-5 text-accent-foreground">
      <h2 className="text-xl font-bold wrap-anywhere">Welcome, {username}</h2>
      <p className="mt-1 text-sm">Review doctor registrations and see who has joined Mindful.</p>
      <Link className={`${buttonVariants()} mt-4`} to="/admin/approvals">Review doctor requests</Link>
    </section>
    <AdminReadState query={accounts} label="account totals" />
    <AdminReadState query={communities} label="community totals" />
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {accounts.isSuccess && [
        ['Registered patients', accounts.data.filter(user => user.role === 'USER').length],
        ['Registered doctors', accounts.data.filter(user => user.role === 'DOCTOR').length],
        ['Pending doctor requests', accounts.data.filter(user => user.role === 'DOCTOR' && user.status === 'PENDING').length],
      ].map(([label, total]) => <div className={panelClass} key={label}>
        <dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{total}</dd>
      </div>)}
      {communities.isSuccess && <div className={panelClass}>
        <dt className="text-sm text-muted-foreground">Communities</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{communities.data.length}</dd>
      </div>}
    </dl>
  </div>
}

function AdminProfile({ id }: { id: number }) {
  const query = useQuery(adminProfile(id))
  if (query.isPending || query.isError) return <AdminReadState query={query} label="your profile" />
  const { username, email, createdAt } = query.data
  return <dl className={`${panelClass} grid gap-4 wrap-anywhere sm:grid-cols-2 [&_dt]:text-sm [&_dt]:text-muted-foreground [&_dd]:font-semibold`}>
    <div><dt>Username</dt><dd>{username}</dd></div>
    <div><dt>Email</dt><dd>{email}</dd></div>
    <div><dt>Role</dt><dd>Administrator</dd></div>
    <div><dt>Member since</dt><dd><time dateTime={createdAt}>{joined(createdAt)}</time></dd></div>
  </dl>
}

export function AdminWorkspace() {
  const { account, status, signOut } = useAuth()
  if (status !== 'ready') return <SessionCheck />
  if (!account) return <Navigate to="/login" replace />
  if (account.role !== 'ADMIN') return <Navigate to={landingFor(account.role)} replace />
  return <>
    <ProfessionalLayout heading="Administration" items={items}>
      <Outlet key={account.id} />
      <button type="button" className={buttonVariants({ variant: 'secondary' })} onClick={signOut}>Sign out</button>
    </ProfessionalLayout>
  </>
}

export function AdminWorkspacePage({ page }: { page: Page }) {
  const { account } = useAuth()
  if (!account) return null
  const id = account.id
  return <section className="space-y-4" aria-label={headings[page]}>
    <h2 className="text-xl font-bold">{headings[page]}</h2>
    {page === 'overview' ? <Overview id={id} username={account.username} />
      : page === 'approvals' ? <PendingApprovals id={id} />
      : page === 'accounts' ? <AccountDirectory id={id} />
      : page === 'communities' ? <CommunityDirectory id={id} />
      : page === 'hospitals' ? <HospitalDirectory id={id} />
      : <AdminProfile id={id} />}
  </section>
}
