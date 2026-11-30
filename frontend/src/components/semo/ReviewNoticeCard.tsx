import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getReviewPhotos } from '../../api/matching'
import chevronRightIcon from '../../assets/icons/icon-chevron-right.svg'
import { useApi } from '../../hooks/useApi'
import type { ReviewPhoto } from '../../types/matching'
import { reviewPhotosPath } from '../../utils/routes'

// 날짜 탭을 바꾸면 다시 마운트되므로, 다시 조회하는 동안 카드가 깜빡이지 않게 마지막 결과를 기억
const lastPhotos = new Map<string, ReviewPhoto[]>()

interface ReviewNoticeCardProps {
  semoId: string
  className?: string
}

export default function ReviewNoticeCard({ semoId, className = '' }: ReviewNoticeCardProps) {
  const navigate = useNavigate()
  // 조회에 실패해도 세모 보기는 그대로 써야 하므로 에러는 표시하지 않음
  const { data } = useApi(`reviewNotice:${semoId}`, () => getReviewPhotos(semoId))

  useEffect(() => {
    if (data) lastPhotos.set(semoId, data)
  }, [data, semoId])

  const photos = data ?? lastPhotos.get(semoId)
  if (!photos?.length) return null

  return (
    <section className={`flex flex-col gap-[10px] ${className}`}>
      <h3 className="text-[16px] font-bold leading-[1.2] text-black">
        확인이 필요한 사진 {photos.length}장<span className="text-danger">*</span>
      </h3>
      <button
        type="button"
        onClick={() => navigate(reviewPhotosPath(semoId), { state: { canGoBack: true } })}
        className="flex h-[83px] w-full items-center justify-between rounded-[14px] border border-line bg-white py-[7px] pl-[7px] pr-[9px] text-left"
      >
        <div className="flex items-center gap-[15px]">
          <img
            src={photos[0].imageUrl}
            alt=""
            className="h-[67px] w-[69px] shrink-0 rounded-[10px] bg-skeleton object-cover"
          />
          <div className="flex flex-col gap-[6px] leading-[1.2]">
            <span className="text-[14px] font-bold text-black">Moment를 정하지 않은 사진</span>
            <span className="text-[11px] text-black">{photos.length}장 검토하기</span>
          </div>
        </div>
        <img src={chevronRightIcon} alt="" className="h-[19px] w-[19px] shrink-0 brightness-0" />
      </button>
    </section>
  )
}
