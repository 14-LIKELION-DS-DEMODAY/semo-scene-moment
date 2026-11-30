import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/client'
import { getMatchingResult } from '../../api/matching'
import Button from '../../components/common/Button'
import StatusView from '../../components/common/StatusView'
import MatchedMomentCard from '../../components/semo/MatchedMomentCard'
import { useApi } from '../../hooks/useApi'
import MobileLayout from '../../layouts/MobileLayout'
import { momentPath, reviewPhotosPath, semoPath } from '../../utils/routes'

// 다시 조회해도 결과가 같은 에러
const FINAL_ERRORS = ['UPLOAD_NOT_FOUND', 'FORBIDDEN']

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

  const goSemo = () => navigate(semoPath(semoId), { replace: true })

  if (error instanceof ApiError && FINAL_ERRORS.includes(error.code)) {
    return <Unavailable message={errorMessage(error)} onLeave={goSemo} />
  }
  if (error || !result) {
    return (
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
    )
  }

  return (
    <div className="flex flex-1 flex-col px-6">
      <h2 className="mt-[60px] text-[26px] font-bold leading-[31px] text-black">
        새로운 순간 {result.newMomentCount}개를 발견했어요!
      </h2>
      <p className="mt-5 text-[14px] leading-[17px] text-black">
        전체 사진 {result.analyzedPhotoCount}장 분석 완료
      </p>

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
        {result.reviewPhotoCount > 0 ? (
          <Button variant="warning" onClick={() => navigate(reviewPhotosPath(semoId, uploadId))}>
            확인이 필요한 사진 {result.reviewPhotoCount}장
          </Button>
        ) : (
          <Button onClick={goSemo}>세모 보기</Button>
        )}
      </div>
    </div>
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
      <header className="flex h-[87px] shrink-0 items-center px-6 pt-[60px]">
        <h1 className="text-[19px] font-bold leading-[1.2] text-black">매칭 결과</h1>
      </header>
      {uploadId ? (
        <Result key={uploadId} semoId={semoId} uploadId={uploadId} />
      ) : (
        <Unavailable message="매칭 결과를 찾을 수 없어요." onLeave={goSemo} />
      )}
    </MobileLayout>
  )
}
