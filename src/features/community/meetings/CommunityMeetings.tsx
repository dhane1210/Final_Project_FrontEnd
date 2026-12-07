import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, Video } from 'lucide-react'
import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth'
import { communityMeetings, displayTime, joinedCommunities } from '@/features/patient/patient-api'
import { PatientState } from '@/features/patient/PatientState'
import { buttonVariants } from '@/shared/ui/button-variants'
import { communityDetail, communityPath, type CommunityWorkspace } from '../community-api'
import { meetingDetail, meetingList, meetingsPath, scheduleMeeting, uuid, type MeetingInput } from './meeting-api'

const MeetingRoom = lazy(() => import('./MeetingRoom').then(({ MeetingRoom }) => ({ default: MeetingRoom })))

export function CommunityMeetings({ accountId, workspace }: { accountId: number; workspace: CommunityWorkspace }) {
  const { communityId = '', meetingId } = useParams()
  const id = Number(communityId)
  if (!Number.isSafeInteger(id) || id <= 0 || String(id) !== communityId || (meetingId && !uuid.safeParse(meetingId).success)) {
    return <PatientState state="error" title="Meeting unavailable" description="Choose a meeting from your community." />
  }
  return <MeetingWorkspace key={`${id}/${meetingId ?? ''}`} accountId={accountId} id={id} room={meetingId} workspace={workspace} />
}

function MeetingWorkspace({ accountId, id, room, workspace }: {
  accountId: number; id: number; room?: string; workspace: CommunityWorkspace
}) {
  const group = useQuery(communityDetail(accountId, id))
  const creator = group.data?.id === id && group.data.createdBy === accountId
  const membership = useQuery({ ...joinedCommunities(accountId), enabled: workspace === 'patient' && group.isSuccess && !creator })
  const eligible = creator || (workspace === 'patient' && membership.isSuccess && membership.data.some(item => item.id === id))
  const base = meetingsPath(id, workspace)
  return <>
    <Link to={room ? base : communityPath(id, workspace)} className={buttonVariants({ variant: 'ghost' })}>
      <ArrowLeft aria-hidden="true" /> {room ? 'All community meetings' : 'Back to community'}
    </Link>
    {group.isPending ? <PatientState state="loading" title="Community meetings" description="Loading community details." />
      : group.isError || group.data.id !== id ? <PatientState state="error" title="Community unavailable"
        description="Could not verify this community." retry={group.refetch} />
      : !creator && workspace === 'patient' && membership.isPending ? <PatientState state="loading" title="Community meetings"
        description="Checking membership." />
      : !creator && workspace === 'patient' && membership.isError ? <PatientState state="error" title="Community meetings"
        description="Could not check membership." retry={membership.refetch} />
      : !eligible ? <PatientState state="error" title="Meeting access unavailable"
        description={workspace === 'doctor' ? 'Only the community creator can open this workspace.' : 'Join this community to open its meetings.'} />
      : room ? <MeetingDetail accountId={accountId} id={id} room={room} workspace={workspace} />
      : <MeetingDirectory accountId={accountId} id={id} workspace={workspace} name={group.data.name} />}
  </>
}

function MeetingDirectory({ accountId, id, name, workspace }: { accountId: number; id: number; name: string; workspace: CommunityWorkspace }) {
  const query = useQuery(meetingList(accountId, id))
  const [showForm, setShowForm] = useState(false)
  const Heading = workspace === 'doctor' ? 'h2' : 'h1'
  const entries = [...(query.data ?? [])].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  return <div className="space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-accent px-5 py-4 text-accent-foreground">
      <div className="min-w-0 wrap-anywhere">
        <Heading className="text-2xl font-bold">Community meetings</Heading>
        <p className="text-sm">{name}</p>
      </div>
      <button type="button" className={buttonVariants()} aria-expanded={showForm} aria-controls="meeting-schedule"
        onClick={() => setShowForm(value => !value)}><CalendarDays aria-hidden="true" /> Schedule a meeting</button>
    </header>
    <div id="meeting-schedule" hidden={!showForm}>
      {showForm && <ScheduleForm accountId={accountId} id={id} />}
    </div>
    {query.isPending ? <PatientState state="loading" title="Meetings" description="Loading the meeting schedule." />
      : query.isError ? <PatientState state="error" title="Meetings" description="Could not load this schedule." retry={query.refetch} />
      : !entries.length ? <PatientState state="empty" title="No community meetings" description="Scheduled meetings will appear here." />
      : <ul className="space-y-2">
        {entries.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="min-w-0 space-y-1 wrap-anywhere">
            <h3 className="font-bold">{'title' in item ? item.title : 'Community meeting'}</h3>
            {'hostName' in item && <p className="text-sm text-muted-foreground">Hosted by {item.hostName}</p>}
            <p className="text-sm text-muted-foreground">
              <time dateTime={item.startTime}>{displayTime(item.startTime)}</time> to <time dateTime={item.endTime}>{displayTime(item.endTime)}</time>
            </p>
          </div>
          {item.meetingId && <Link to={`${meetingsPath(id, workspace)}/${item.meetingId}`} className={buttonVariants({ variant: 'secondary' })}>
            <Video aria-hidden="true" /> Open meeting
          </Link>}
        </li>)}
      </ul>}
  </div>
}

const inputClass = 'block w-full rounded-md border border-input bg-background px-3 py-2 text-sm'

function ScheduleForm({ accountId, id }: { accountId: number; id: number }) {
  const client = useQueryClient()
  const [validation, setValidation] = useState('')
  const create = useMutation({
    mutationFn: (input: MeetingInput) => scheduleMeeting(id, input),
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: meetingList(accountId, id).queryKey }),
        client.invalidateQueries({ queryKey: communityMeetings(accountId, id).queryKey }),
      ])
    },
  })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending) return
    setValidation('')
    const form = event.currentTarget
    const data = new FormData(form)
    const title = String(data.get('title') ?? '').trim()
    const description = String(data.get('description') ?? '').trim()
    const start = new Date(String(data.get('start') ?? ''))
    const end = new Date(String(data.get('end') ?? ''))
    if (!title || !Number.isFinite(+start) || !Number.isFinite(+end) || end <= start) {
      setValidation('Enter a title and an end time after the start time.')
      return
    }
    try {
      await create.mutateAsync({ title, description, startTime: start.toISOString(), endTime: end.toISOString() })
      form.reset()
    } catch {
      // Keep the entered schedule available for another attempt.
    }
  }

  return <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
    <fieldset className="space-y-3" disabled={create.isPending}>
      <legend className="font-bold">New meeting</legend>
      <label className="block space-y-1 text-sm"><span>Title</span><input name="title" required maxLength={255} className={inputClass} /></label>
      <label className="block space-y-1 text-sm"><span>Description</span><textarea name="description" maxLength={1000} rows={2} className={inputClass} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm"><span>Starts at</span><input name="start" type="datetime-local" required className={inputClass} /></label>
        <label className="block space-y-1 text-sm"><span>Ends at</span><input name="end" type="datetime-local" required className={inputClass} /></label>
      </div>
      <p className="text-xs text-muted-foreground">Times use your browser’s local timezone.</p>
      <button className={buttonVariants()} type="submit">{create.isPending ? 'Saving…' : 'Save meeting'}</button>
    </fieldset>
    {validation && <p role="alert" className="text-sm text-destructive">{validation}</p>}
    {create.isError && <p role="alert" className="text-sm text-destructive">Could not confirm the meeting. Check the schedule before trying again.</p>}
    {create.isSuccess && !validation && <p role="status" className="text-sm">Meeting scheduled.</p>}
  </form>
}

function MeetingDetail({ accountId, id, room, workspace }: { accountId: number; id: number; room: string; workspace: CommunityWorkspace }) {
  const { sessionToken } = useAuth()
  const query = useQuery(meetingDetail(accountId, id, room))
  const Heading = workspace === 'doctor' ? 'h2' : 'h1'
  if (query.isPending) return <PatientState state="loading" title="Meeting" description="Loading meeting details." />
  if (query.isError) return <PatientState state="error" title="Meeting unavailable" description="This meeting could not be opened." retry={query.refetch} />

  const meeting = query.data
  return <>
    <header className="space-y-2 rounded-xl border border-border bg-accent p-5 text-accent-foreground wrap-anywhere">
      <Heading className="text-2xl font-bold">{meeting.title}</Heading>
      <p className="text-sm">
        <time dateTime={meeting.startTime}>{displayTime(meeting.startTime)}</time> to <time dateTime={meeting.endTime}>{displayTime(meeting.endTime)}</time>
      </p>
      <p className="text-sm">Hosted by {meeting.hostName}</p>
      {meeting.description && <p className="max-w-prose text-sm whitespace-pre-wrap">{meeting.description}</p>}
    </header>
    {meeting.isActive && sessionToken ? <Suspense fallback={<PatientState state="loading" title="Meeting room" description="Preparing meeting controls." />}>
      <MeetingRoom meeting={meeting} accountId={accountId} token={sessionToken} />
    </Suspense>
      : <PatientState state="empty" title="Meeting unavailable" description="This meeting is currently closed." />}
  </>
}
