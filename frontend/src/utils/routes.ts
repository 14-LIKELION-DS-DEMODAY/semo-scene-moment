export const semoPath = (semoId: string) => `/semo/${semoId}`
export const uploadPath = (semoId: string) => `/upload/${semoId}`
export const analysisPath = (semoId: string, uploadId: string) =>
  `/semo/${semoId}/uploads/${uploadId}/analysis`
export const matchingPath = (semoId: string, uploadId?: string) =>
  `/semo/${semoId}/matching${uploadId ? `?uploadId=${uploadId}` : ''}`
export const reviewPhotosPath = (semoId: string, uploadId?: string) =>
  `/semo/${semoId}/review-photos${uploadId ? `?uploadId=${uploadId}` : ''}`
export const momentPath = (semoId: string, momentId: string) => `/semo/${semoId}/moments/${momentId}`
export const photoPath = (semoId: string, momentId: string, photoId: string) =>
  `/semo/${semoId}/moments/${momentId}/photos/${photoId}`

// history state: 바로 아래에 쌓인 화면 정보. 사라진 화면을 히스토리에 남기지 않을 때 사용
export interface BackState {
  /** Moment 상세·사진 보기: 세모 보기에서 차례로 들어옴 */
  fromSemo?: boolean
  /** 사진 보기: 바로 아래에 있는 Moment 상세 */
  momentId?: string
}

// 업로드 성공 후 이동 경로
export const afterUploadPath = analysisPath
// 분석 완료 후 이동 경로
export const afterAnalysisPath = matchingPath
// 분석 취소 후 이동 경로
export const afterCancelPath = semoPath
