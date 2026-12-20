import type { AssignResult, MatchingResult, PhotoAssignment, ReviewPhoto } from '../types/matching'
import { api } from './client'

export const getMatchingResult = (uploadId: string) =>
  api<MatchingResult>(`/api/uploads/${encodeURIComponent(uploadId)}/result`)

export const getReviewPhotos = (semoId: string) =>
  api<ReviewPhoto[]>(`/api/semos/${encodeURIComponent(semoId)}/review-photos`)

export const assignPhoto = (photoId: number, assignment: PhotoAssignment) =>
  api<AssignResult>(`/api/photos/${photoId}/assign`, { method: 'POST', body: assignment })
