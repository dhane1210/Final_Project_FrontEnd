import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { patientAppointment, patientQuery } from '../patient-api'

const doctor = z.object({
  id: z.number(),
  user: z.object({ username: z.string() }),
  specialty: z.string().nullish(),
  badgeTier: z.string().nullish(),
})

const hospital = z.object({
  id: z.number(),
  name: z.string(),
  address: z.string().nullish(),
})

const slot = z.object({
  id: z.number(),
  doctorId: z.number(),
  hospital,
  startTime: z.string(),
  endTime: z.string(),
  isAvailable: z.boolean(),
})

export type AvailableDoctor = z.infer<typeof doctor>
export const appointmentHistoryPath = '/patient/appointments'
export const bookingPath = `${appointmentHistoryPath}/book`

export const availableDoctors = (accountId: number) =>
  patientQuery(accountId, ['available-doctors'], '/doctors/available', z.array(doctor), true)
export const bookingHospitals = (accountId: number, doctorId: number) =>
  patientQuery(accountId, ['booking-hospitals', doctorId], `/appointments/doctor/${doctorId}/hospitals`, z.array(hospital), true)
export const bookingSlots = (accountId: number, doctorId: number, hospitalId: number) => patientQuery(
  accountId, ['booking-slots', doctorId, hospitalId],
  `/appointments/availability?doctorId=${doctorId}&hospitalId=${hospitalId}`,
  z.array(slot.refine(item => item.doctorId === doctorId && item.hospital.id === hospitalId)), true,
)

export async function bookAppointment(request: {
  doctorId: number; hospitalId: number; availabilitySlotId: number; reason?: string
}) {
  const { data } = await apiClient.post('/appointments', request, { verifySessionOnUnauthorized: true })
  return patientAppointment.pick({ status: true }).parse(data)
}
