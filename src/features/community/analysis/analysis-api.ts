import { z } from 'zod'
import { apiClient } from '@/shared/api/client'
import { patientQuery } from '@/features/patient/patient-api'

const result = z.object({
  id: z.number(),
  sourceId: z.number(),
  contentType: z.enum(['POST', 'BLOG']),
  userId: z.number(),
  communityId: z.number(),
  prediction: z.string().min(1),
  confidenceScore: z.number().min(0).max(1),
  createdAt: z.iso.datetime({ offset: true }),
})

export type AnalysisSource = { sourceId: number; contentType: 'POST' | 'BLOG'; communityId: number }

function resultFor(accountId: number, communityId: number) {
  return result.refine(value => value.userId === accountId && value.communityId === communityId)
    .transform(({ id, sourceId, contentType, prediction, confidenceScore, createdAt }) =>
      ({ id, sourceId, contentType, prediction, confidenceScore, createdAt }))
}

export const savedAnalysis = (accountId: number, communityId: number) =>
  patientQuery(accountId, ['saved-analysis', communityId], `/nlp/community/${communityId}`,
    z.array(resultFor(accountId, communityId)))

export async function analyzeSource(accountId: number, { sourceId, contentType, communityId }: AnalysisSource) {
  const { data } = await apiClient.post('/nlp/analyze', { sourceId, contentType, communityId }, { timeout: 15000 })
  return resultFor(accountId, communityId)
    .refine(value => value.sourceId === sourceId && value.contentType === contentType)
    .parse(data)
}
