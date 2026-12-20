export interface MatchedMoment {
  momentId: number
  name: string
  startAt: string
  photoCount: number
  participantCount: number
  thumbnailUrl: string | null
}

export interface MatchingResult {
  newMomentCount: number
  analyzedPhotoCount: number
  reviewPhotoCount: number
  moments: MatchedMoment[]
}

export interface ReviewPhoto {
  photoId: number
  imageUrl: string
  takenAt: string | null
  candidates: MatchedMoment[]
}

export type PhotoAssignment = { momentId: number } | { newMoment: true }

export interface AssignResult {
  momentId: number
  remainingReviewCount: number
}
