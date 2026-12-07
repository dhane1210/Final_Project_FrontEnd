import { queryOptions } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { communitySchema } from '@/features/patient/patient-api'

const doctorProfile = z.object({
  id: z.number(),
  user: z.object({ username: z.string() }),
  specialty: z.string().nullish(),
  licenseNo: z.string().nullish(),
  badgeTier: z.enum(['NOVICE', 'INTERMEDIATE', 'EXPERT', 'MASTER', 'GRANDMASTER']).nullish(),
  totalPoints: z.number().nullish(),
  xpPoints: z.number().nullish(),
  communitiesCreated: z.number().nullish(),
  postsCreated: z.number().nullish(),
  engagementScore: z.number().nullish(),
})

const communityStats = z.object({
  totalCommunities: z.number(),
  totalMembers: z.number(),
  totalPatients: z.number(),
})

const appointmentStats = z.object({
  totalAppointments: z.number(),
  pendingAppointments: z.number(),
  confirmedAppointments: z.number(),
  completedAppointments: z.number(),
  cancelledAppointments: z.number(),
})

export const appointment = z.object({
  id: z.number(),
  doctorId: z.number(),
  scheduledAt: z.string(),
  hospital: z.object({ name: z.string() }).nullish(),
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
})

export function doctorQuery<T>(id: number, key: string, url: string, schema: z.ZodType<T>, publicRead = false) {
  return queryOptions({
    queryKey: ['doctor', id, key],
    queryFn: async ({ signal }) => schema.parse((await apiClient.get(url, {
      signal,
      headers: publicRead ? { Authorization: false } : undefined,
    })).data),
    retry: (failures, error) => failures < 1 && axios.isAxiosError(error) &&
      (!error.response || error.response.status >= 500),
  })
}

export const doctorProfileQuery = (id: number) =>
  doctorQuery(id, 'profile', `/doctors/${id}`, doctorProfile.refine(profile => profile.id === id), true)

export const doctorCommunityStats = (id: number) =>
  doctorQuery(id, 'community-stats', `/doctors/${id}/stats`, communityStats)

export const doctorCommunities = (id: number) =>
  doctorQuery(id, 'communities', '/communities/mine', z.array(communitySchema))

export const doctorAppointmentStats = (id: number) =>
  doctorQuery(id, 'appointment-stats', '/appointments/doctor/stats', appointmentStats)

export const doctorAppointments = (id: number) =>
  doctorQuery(id, 'appointments', '/appointments/doctor/my-appointments',
    z.array(appointment.refine(visit => visit.doctorId === id)))

export const badgeLabel = (value: string) => value[0] + value.slice(1).toLowerCase()
