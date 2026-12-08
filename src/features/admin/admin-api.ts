import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'

const status = z.enum(['PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED'])
const account = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string(),
  role: z.enum(['USER', 'DOCTOR']),
  status,
  createdAt: z.iso.datetime({ offset: true }),
})
const community = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullish(),
  topicTag: z.string().nullish(),
})
const profile = account.omit({ status: true }).extend({ role: z.literal('ADMIN') })

export type DirectoryAccount = z.infer<typeof account>
export type DoctorDecision = 'approve' | 'reject'

function adminQuery<T>(id: number, key: string, path: string, schema: z.ZodType<T>) {
  return queryOptions({
    queryKey: ['admin', id, key],
    queryFn: async ({ signal }) => schema.parse((await apiClient.get(path, { signal })).data),
    retry: false,
  })
}

export const adminAccounts = (id: number) => adminQuery(id, 'accounts', '/admin/accounts', z.array(account))
export const pendingDoctors = (id: number) => adminQuery(id, 'pending-doctors', '/admin/pending-doctors',
  z.array(account.extend({ role: z.literal('DOCTOR'), status: z.literal('PENDING') })))
export const adminCommunities = (id: number) => adminQuery(id, 'communities', '/communities', z.array(community))
export const adminProfile = (id: number) => adminQuery(id, 'profile', '/users/me', profile.refine(user => user.id === id))

export async function decideDoctor(id: number, decision: DoctorDecision) {
  await apiClient.post(`/admin/${decision}-doctor/${id}`, undefined, { verifySessionOnUnauthorized: true })
}

const hospital = z.object({
  id: z.number(),
  name: z.string(),
  address: z.string(),
  contactNumber: z.string().nullish(),
  website: z.string().nullish(),
})
export type Hospital = z.infer<typeof hospital>
export type HospitalFields = { name: string; address: string; contactNumber: string; website: string }

export const adminHospitals = (id: number) => adminQuery(id, 'hospitals', '/hospitals', z.array(hospital))

export async function saveHospital(fields: HospitalFields, id?: number) {
  const config = { verifySessionOnUnauthorized: true }
  const response = id === undefined
    ? await apiClient.post('/hospitals', fields, config)
    : await apiClient.put(`/hospitals/${id}`, fields, config)
  return hospital.parse(response.data)
}
