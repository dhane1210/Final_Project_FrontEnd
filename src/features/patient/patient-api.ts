import { queryOptions } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'

export const communitySchema = z.object({
  id: z.number(), name: z.string(), description: z.string().nullish(), topicTag: z.string().nullish(),
})

export const patientAppointment = z.object({
  id: z.number(), doctorName: z.string().nullish(), scheduledAt: z.string(),
  hospital: z.object({ name: z.string() }).nullish(),
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
})

const meeting = z.object({
  id: z.number(), title: z.string().nullish(), startTime: z.string(), isActive: z.boolean(),
})

const profile = z.object({
  id: z.number(), username: z.string(), email: z.string(), role: z.literal('USER'),
  createdAt: z.string().nullish(),
})

export function patientQuery<T>(accountId: number, key: readonly (string | number)[], path: string, schema: z.ZodType<T>, publicRead = false) {
  return queryOptions({
    queryKey: ['patient', accountId, ...key],
    queryFn: async ({ signal }) => schema.parse((await apiClient.get(path, { signal, headers: publicRead ? { Authorization: false } : undefined })).data),
    retry: (failures, error) => failures < 1 && axios.isAxiosError(error) &&
      (!error.response || error.response.status >= 500),
  })
}

export const joinedCommunities = (id: number) => patientQuery(id, ['communities'], '/communities/joined', z.array(communitySchema))
export const appointments = (id: number) => patientQuery(id, ['appointments'], '/appointments/mine', z.array(patientAppointment))
export const communityMeetings = (id: number, communityId: number) =>
  patientQuery(id, ['meetings', communityId], `/meetings/community/${communityId}`, z.array(meeting))
export const patientProfile = (id: number) =>
  patientQuery(id, ['profile'], '/users/me', profile.refine(account => account.id === id))

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const displayTime = (value: string) => dateTime.format(new Date(value))
