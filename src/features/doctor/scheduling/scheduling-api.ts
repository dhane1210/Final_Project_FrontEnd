import axios from 'axios'
import { z } from 'zod'
import { appointment, doctorQuery } from '../doctor-api'

const hospital = z.object({ id: z.number(), name: z.string() })

const slot = z.object({
  id: z.number(),
  doctorId: z.number(),
  hospital,
  startTime: z.string(),
  endTime: z.string(),
  isAvailable: z.boolean(),
})

const appointmentDetails = appointment.extend({
  userName: z.string().nullish(),
  notes: z.string().nullish(),
})

export type AppointmentStatus = z.infer<typeof appointment>['status']
export type ManagedAppointment = z.infer<typeof appointmentDetails>

export const hospitalCatalog = (id: number) => doctorQuery(id, 'hospital-catalog', '/hospitals', z.array(hospital), true)
export const associatedHospitals = (id: number) =>
  doctorQuery(id, 'associated-hospitals', '/appointments/doctor/hospitals', z.array(hospital))
export const doctorAvailability = (id: number) =>
  doctorQuery(id, 'availability', '/appointments/doctor/availability', z.array(slot.refine(item => item.doctorId === id)))
export const managedAppointments = (id: number) =>
  doctorQuery(id, 'appointment-management', '/appointments/doctor/my-appointments',
    z.array(appointmentDetails.refine(item => item.doctorId === id)))

export const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: 'Pending', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No-show',
}

export function statusActions(item: ManagedAppointment, now = Date.now()): AppointmentStatus[] {
  if (item.status === 'PENDING') return ['CONFIRMED', 'CANCELLED']
  if (item.status !== 'CONFIRMED') return []
  return Date.parse(item.scheduledAt) <= now ? ['CANCELLED', 'COMPLETED', 'NO_SHOW'] : ['CANCELLED']
}

export const schedulingWrite = { verifySessionOnUnauthorized: true }

export function responseStatus(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

export function schedulingError(error: unknown, conflict: string) {
  switch (responseStatus(error)) {
    case 400: return 'Spring rejected the submitted details. Review them and try again.'
    case 403: return 'You do not have permission to make this change.'
    case 404: return 'This item is no longer available. The list has been refreshed.'
    case 409: return conflict
    case 503: return 'Scheduling is busy. Wait a moment and try again.'
    case 401: return 'Spring could not apply this change. Review the refreshed list before trying again.'
    default: return 'The change could not be saved. Check your connection and try again.'
  }
}

export function shouldRefreshAfterWrite(error: unknown) {
  return error == null || [401, 404, 409].some(status => status === responseStatus(error))
}
