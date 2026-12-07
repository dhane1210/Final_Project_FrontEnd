import axios from 'axios'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { patientQuery } from '@/features/patient/patient-api'
import { communityPath, type CommunityWorkspace } from '../community-api'

export const uuid = z.string().regex(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/)
const instant = z.iso.datetime({ offset: true })
const summary = z.object({
  id: z.int().positive(), communityId: z.int().positive(), startTime: instant, endTime: instant, isActive: z.boolean(),
})
const meeting = summary.extend({
  meetingId: uuid, title: z.string(), description: z.string(), hostId: z.int().positive(), hostName: z.string(),
})
const listed = z.union([meeting, summary.extend({ meetingId: z.null().optional() })])
export type Meeting = z.infer<typeof meeting>
export type MeetingInput = Pick<Meeting, 'title' | 'description' | 'startTime' | 'endTime'>

export const meetingsPath = (id: number, workspace: CommunityWorkspace) => `${communityPath(id, workspace)}/meetings`

export const meetingList = (accountId: number, id: number) =>
  patientQuery(accountId, ['meeting-list', id], `/meetings/community/${id}`,
    z.array(listed.refine(value => value.communityId === id)))

export const meetingDetail = (accountId: number, id: number, room: string) =>
  patientQuery(accountId, ['meeting-detail', id, room], `/meetings/${room}`,
    meeting.refine(value => value.communityId === id && value.meetingId === room))

export async function scheduleMeeting(communityId: number, input: MeetingInput) {
  const { data } = await apiClient.post('/meetings', { communityId, ...input }, { verifySessionOnUnauthorized: true })
  return meeting.refine(value => value.communityId === communityId).parse(data)
}

const roster = z.array(z.object({ id: z.int().positive() }))

export async function hasAttendance(id: number, accountId: number, token: string, signal?: AbortSignal) {
  const options = { signal, headers: { Authorization: `Bearer ${token}` }, preserveAuthorization: true }
  try {
    const { data } = await apiClient.get(`/meetings/${id}/attendees`, options)
    return roster.parse(data).some(person => person.id === accountId)
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error
    if (error.response?.status === 403) return false
    if (error.response?.status === 401) {
      // The servlet error dispatch can return 401 for a caller without an attendee row.
      const { data } = await apiClient.get<{ id: number }>('/users/me', options)
      if (data.id === accountId) return false
    }
    throw error
  }
}

export function registerAttendance(id: number) {
  return apiClient.post(`/meetings/${id}/join`, undefined, { verifySessionOnUnauthorized: true })
}

export function leaveAttendance(id: number, token: string) {
  // Cleanup can finish after the active account changes. Use only the departing session.
  return apiClient.post(`/meetings/${id}/leave`, undefined, {
    headers: { Authorization: `Bearer ${token}` }, preserveAuthorization: true,
  })
}
