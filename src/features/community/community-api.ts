import { z } from 'zod'
import { communitySchema, patientQuery } from '@/features/patient/patient-api'

const detail = communitySchema.extend({ createdBy: z.number().nullish() })
const publicDoctor = z.object({ user: z.object({ username: z.string() }) })

export const communityDirectory = (accountId: number) =>
  patientQuery(accountId, ['community-directory'], '/communities', z.array(communitySchema), true)

export const communityDetail = (accountId: number, communityId: number) =>
  patientQuery(accountId, ['community-detail', communityId], `/communities/${communityId}`, detail, true)

export const communityCreator = (accountId: number, creatorId: number) =>
  patientQuery(accountId, ['community-creator', creatorId], `/doctors/${creatorId}`, publicDoctor, true)

export type CommunityWorkspace = 'patient' | 'doctor'
export const communityPath = (id: number, workspace: CommunityWorkspace = 'patient') => `/${workspace}/communities/${id}`
