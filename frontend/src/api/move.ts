import { api } from './client'
import type { MatchedMoment } from '../types/matching'

export const getMoveTargets = (semoId: string, excludeMomentId: string) =>
  api<MatchedMoment[]>(`/api/semos/${semoId}/moments?excludeMomentId=${excludeMomentId}`)

export const movePhoto = (photoId: string, momentId: number) =>
  api<{ fromMomentDeleted: boolean }>(`/api/photos/${photoId}/moment`, {
    method: 'PATCH',
    body: { momentId },
  })
