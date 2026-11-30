import { formatPhotoDate } from './photo'

// 예: "2026-10-29T12:00:00" → "2026.10.29 12:00"
export const formatMomentDateTime = (startAt: string) => formatPhotoDate(startAt)

// 예: "26.10.29 12:00"
export const formatMomentDateTimeShort = (startAt: string) => formatMomentDateTime(startAt).slice(2)
