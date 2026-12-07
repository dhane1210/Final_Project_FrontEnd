import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, MessageCircle, Send } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth'
import { displayTime } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { buttonVariants } from '@/shared/ui/button-variants'
import { cn } from '@/shared/utils'
import { communityDetail, communityPath, type CommunityWorkspace } from '../community-api'
import { isBlankMessage, messageLimit } from './chat-api'
import { useCommunityChat } from './useCommunityChat'

export function CommunityChat({ accountId, workspace }: { accountId: number; workspace: CommunityWorkspace }) {
  const { communityId = '' } = useParams()
  const id = Number(communityId)
  if (!/^[1-9][0-9]*$/.test(communityId) || !Number.isSafeInteger(id)) {
    return <PatientState state="error" title="Community unavailable" description="Choose a community from the directory." />
  }
  return <ChatRoom key={id} id={id} accountId={accountId} workspace={workspace} />
}

function ChatRoom({ id, accountId, workspace }: { id: number; accountId: number; workspace: CommunityWorkspace }) {
  const { sessionToken } = useAuth()
  const detail = useQuery(communityDetail(accountId, id))
  const Heading = workspace === 'doctor' ? 'h2' : 'h1'
  return <>
    <Link to={communityPath(id, workspace)} className={buttonVariants({ variant: 'ghost' })}>
      <ArrowLeft aria-hidden="true" /> Back to community
    </Link>
    {detail.isPending ? <PatientState state="loading" title="Community chat" description="Loading community details." />
      : detail.isError || detail.data.id !== id ? <PatientState state="error" title="Community unavailable"
        description="This community could not be opened." retry={detail.refetch} />
      : workspace === 'doctor' && detail.data.createdBy !== accountId ? <PatientState state="error" title="Management unavailable"
        description="Only the community creator can open this workspace." />
      : sessionToken && <section aria-labelledby="chat-title" className="overflow-hidden rounded-xl border border-border bg-card">
        <header className="flex items-center gap-3 border-b border-border bg-accent px-4 py-4 text-accent-foreground sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
            <MessageCircle aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 wrap-anywhere">
            <Heading id="chat-title" className="text-xl font-bold">Community chat</Heading>
            <p className="text-sm">{detail.data.name}</p>
          </div>
        </header>
        <ChatConversation accountId={accountId} roomId={`community-${id}`} token={sessionToken} />
      </section>}
  </>
}

const connectionLabel = {
  connecting: 'Connecting to chat…',
  joining: 'Checking room access…',
  connected: 'Connected',
  reconnecting: 'Disconnected. Reconnecting…',
  unavailable: 'Chat connection unavailable.',
  forbidden: 'Chat is available to current community members and the creator.',
  unauthorized: 'Your chat session could not be verified.',
}

function ChatConversation({ accountId, roomId, token }: { accountId: number; roomId: string; token: string }) {
  const chat = useCommunityChat(accountId, roomId, token)
  const scroller = useRef<HTMLDivElement>(null)
  const followLatest = useRef(true)
  const latestId = chat.messages.at(-1)?.id
  const count = [...chat.draft].length
  const restricted = chat.connection === 'forbidden' || chat.connection === 'unauthorized'

  useEffect(() => {
    const viewport = scroller.current
    if (viewport && followLatest.current) viewport.scrollTop = viewport.scrollHeight
  }, [latestId])

  return <>
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-sm sm:px-6">
      <p role="status" className="flex items-center gap-2">
        <span aria-hidden="true" className={cn('size-2 rounded-full', chat.connection === 'connected' ? 'bg-primary' : 'bg-muted-foreground')} />
        {connectionLabel[chat.connection]}
      </p>
      {chat.connection === 'unavailable' && <button type="button" className={buttonVariants({ variant: 'secondary' })}
        onClick={chat.reconnect}>Reconnect</button>}
    </div>
    {!restricted && <>
      <div ref={scroller} role="log" aria-label="Chat messages" tabIndex={0}
        className="min-h-52 max-h-[55vh] overflow-y-auto p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:min-h-72 sm:px-6"
        onScroll={({ currentTarget }) => {
          followLatest.current = currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight < 80
        }}>
        {chat.history.isPending && chat.connection === 'connected' && <p role="status" className="text-sm text-muted-foreground">Loading message history…</p>}
        {chat.history.isError && <div className="space-y-2 pb-3 text-sm">
          <p role="alert" className="text-destructive">Could not load message history.</p>
          <button type="button" className={buttonVariants({ variant: 'secondary' })}
            disabled={chat.connection !== 'connected' || chat.history.isFetching} onClick={() => void chat.history.refetch()}>Reload history</button>
        </div>}
        {chat.history.isSuccess && chat.messages.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No messages yet. Start the conversation.</p>}
        <ol className="space-y-3">
          {chat.messages.map(message => {
            const own = message.userId === accountId
            return <li key={message.id} className={cn('flex', own && 'justify-end')}>
              <article className={cn('max-w-[90%] space-y-1 rounded-xl border border-border px-3 py-2 wrap-anywhere sm:max-w-[78%]',
                own ? 'bg-accent text-accent-foreground' : 'bg-muted text-foreground')}>
                <p className="flex flex-wrap items-baseline gap-x-2 text-xs">
                  <span className="font-semibold">{own ? 'You' : message.username}</span>
                  <time dateTime={message.timestamp} className="text-muted-foreground">{displayTime(message.timestamp)}</time>
                </p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.message}</p>
              </article>
            </li>
          })}
        </ol>
      </div>
      <form className="space-y-2 border-t border-border p-4 sm:px-6" onSubmit={event => { event.preventDefault(); chat.send() }}>
        <label htmlFor="chat-draft" className="text-sm font-semibold">Message</label>
        <textarea id="chat-draft" rows={2} value={chat.draft} aria-describedby="chat-limit" aria-invalid={count > messageLimit}
          onChange={event => chat.setDraft(event.target.value)} placeholder="Write to your community…"
          className="block w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm" />
        {chat.sendError && <p role="alert" className="text-sm text-destructive">{chat.sendError}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="chat-limit" className={cn('text-xs', count > messageLimit ? 'text-destructive' : 'text-muted-foreground')}>
            {count.toLocaleString()} / 1,000 characters{count > messageLimit ? ' · Shorten your message to send it.' : ''}
          </p>
          <button type="submit" className={buttonVariants()} disabled={chat.connection !== 'connected' || chat.sending || isBlankMessage(chat.draft) || count > messageLimit}>
            <Send aria-hidden="true" /> {chat.sending ? 'Sending…' : 'Send message'}
          </button>
        </div>
      </form>
    </>}
  </>
}
