import { useState, type MouseEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/client'
import { getMatchingResult } from '../../api/matching'
import Button from '../../components/common/Button'
import ConfirmModal from '../../components/common/ConfirmModal'
import Header from '../../components/common/Header'
import StatusView from '../../components/common/StatusView'
import MatchedMomentCard from '../../components/semo/MatchedMomentCard'
import { useApi } from '../../hooks/useApi'
import MobileLayout from '../../layouts/MobileLayout'
import { momentPath, reviewPhotosPath, semoPath } from '../../utils/routes'

// 다시 조회해도 결과가 같은 에러
const FINAL_ERRORS = ['UPLOAD_NOT_FOUND', 'FORBIDDEN']

function TitleHeader() {
  return (
    <header className="flex h-[87px] shrink-0 items-center px-6 pt-[60px]">
      <h1 className="text-[19px] font-bold leading-[1.2] text-black">매칭 결과</h1>
    </header>
  )
}

function Unavailable({ message, onLeave }: { message: string; onLeave: () => void }) {
  return (
    <div className="flex flex-1 flex-col px-6">
      <p role="status" className="py-24 text-center text-[13px] text-muted">
        {message}
      </p>
      <div className="mt-auto pb-[50px] pt-8">
        <Button onClick={onLeave}>세모 보기</Button>
      </div>
    </div>
  )
}

function Result({ semoId, uploadId }: { semoId: string; uploadId: string }) {
  const navigate = useNavigate()
  const { data: result, error, reload } = useApi(`result:${uploadId}`, () =>
    getMatchingResult(uploadId),
  )

  const [confirmOpen, setConfirmOpen] = useState(false)

  const goSemo = () => navigate(semoPath(semoId), { replace: true })
  const goReview = () => navigate(reviewPhotosPath(semoId, uploadId), { state: { canGoBack: true } })

  // ConfirmModal은 배경과 왼쪽 버튼이 모두 onCancel이라, 배경은 여기서 가로채 닫기만 함
  const closeOnBackdrop = (e: MouseEvent) => {
    if ((e.target as HTMLElement).getAttribute('aria-label') !== '닫기') return
    e.stopPropagation()
    setConfirmOpen(false)
  }

  if (error instanceof ApiError && FINAL_ERRORS.includes(error.code)) {
    return (
      <>
        <TitleHeader />
        <Unavailable message={errorMessage(error)} onLeave={goSemo} />
      </>
    )
  }
  if (error || !result) {
    return (
      <>
        <TitleHeader />
        <div className="flex flex-1 flex-col">
          <StatusView error={error} onRetry={reload} />
          {!!error && (
            <div className="mt-auto px-6 pb-[50px] pt-8">
              <Button variant="secondary" onClick={goSemo}>
                세모 보기
              </Button>
            </div>
          )}
        </div>
      </>
    )
  }

  const needsReview = result.reviewPhotoCount > 0
  // 새 순간이 없을 때 순간에 들어간 사진은 모두 기존 순간에 더해진 것
  const placedPhotoCount = result.analyzedPhotoCount - result.reviewPhotoCount
  const heading =
    result.newMomentCount > 0
      ? `새로운 순간 ${result.newMomentCount}개를 발견했어요!`
      : placedPhotoCount > 0
        ? '사진을 순간에 담았어요!'
        : '사진을 확인해 주세요'
  const description =
    result.newMomentCount === 0 && placedPhotoCount <= 0
      ? '촬영 정보가 부족한 사진이 있어요. 어떤 순간인지 직접 골라 주세요.'
      : `전체 사진 ${result.analyzedPhotoCount}장 분석 완료`

  return (
    <>
      {needsReview ? (
        <Header variant="back" title="매칭 결과" onBack={() => setConfirmOpen(true)} />
      ) : (
        <TitleHeader />
      )}
      <div className="flex flex-1 flex-col px-6">
        <h2 className="mt-[60px] text-[26px] font-bold leading-[31px] text-black">
          {heading}
        </h2>
        <p className="mt-5 text-[14px] leading-[17px] text-black">{description}</p>

        <ul className="mt-[30px] flex max-h-[494px] flex-col gap-[10px] overflow-y-auto [scrollbar-width:none]">
          {result.moments.map((m) => (
            <MatchedMomentCard
              key={m.momentId}
              moment={m}
              onOpen={() => navigate(momentPath(semoId, String(m.momentId)))}
            />
          ))}
        </ul>

        <div className="mt-auto pb-[50px] pt-[30px]">
          {needsReview ? (
            <Button variant="warning" onClick={goReview}>
              확인이 필요한 사진 {result.reviewPhotoCount}장
            </Button>
          ) : (
            <Button onClick={goSemo}>세모 보기</Button>
          )}
        </div>
      </div>
      <div onClickCapture={closeOnBackdrop}>
        <ConfirmModal
          open={confirmOpen}
          title="매칭을 취소하겠습니까?"
          description={
            '일부 사진이 매칭되지 않은 상태로 남습니다.\n확인하지 않은 사진은 자동으로 분류되지 않습니다.'
          }
          cancelLabel="수동 매칭 하기"
          confirmLabel="취소"
          onCancel={goReview}
          onConfirm={goSemo}
        />
      </div>
    </>
  )
}

export default function ResultPage() {
  const { semoId = '' } = useParams<{ semoId: string }>()
  const [searchParams] = useSearchParams()
  const uploadId = searchParams.get('uploadId')
  const navigate = useNavigate()

  const goSemo = () => navigate(semoPath(semoId), { replace: true })

  return (
    <MobileLayout>
      {uploadId ? (
        <Result key={uploadId} semoId={semoId} uploadId={uploadId} />
      ) : (
        <>
          <TitleHeader />
          <Unavailable message="매칭 결과를 찾을 수 없어요." onLeave={goSemo} />
        </>
      )}
    </MobileLayout>
  )
}
