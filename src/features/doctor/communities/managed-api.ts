import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/client'

export const managedDirectoryPath = '/doctor/communities'
export const managedCommunityPath = (id: number) => `${managedDirectoryPath}/${id}`
export const managementWrite = { verifySessionOnUnauthorized: true }

const roster = z.array(z.object({
  id: z.number(),
  username: z.string(),
  role: z.enum(['USER', 'DOCTOR', 'ADMIN']),
}))

export const rosterQuery = (accountId: number, id: number) => queryOptions({
  queryKey: ['doctor', accountId, 'community-roster', id],
  queryFn: async ({ signal }) => roster.parse((await apiClient.get(`/communities/${id}/members`, {
    signal, verifySessionOnUnauthorized: true,
  })).data),
  retry: false,
})
