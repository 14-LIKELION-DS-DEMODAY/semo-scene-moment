import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/client'
import { assignPhoto, getReviewPhotos } from '../../api/matching'
import Button from '../../components/common/Button'
import Header from '../../components/common/Header'
import StatusView from '../../components/common/StatusView'
import Toast from '../../components/common/Toast'
import MomentPicker from '../../components/semo/MomentPicker'
import type { MomentChoice } from '../../components/semo/MomentPicker'
import { useApi } from '../../hooks/useApi'
import { useToast } from '../../hooks/useToast'
import MobileLayout from '../../layouts/MobileLayout'
import { formatPhotoDate } from '../../utils/photo'
import { matchingPath, semoPath } from '../../utils/routes'

function ReviewPhotos({ semoId, onDone }: { semoId: string; onDone: () => void }) {
  // 저장할 때마다 값을 올려 목록을 다시 조회 (새로 만든 Moment가 다음 사진의 후보에 들어오도록)
  const [round, setRound] = useState(0)
  const { data, error, reload } = useApi(`review:${semoId}:${round}`, async () => ({
    round,
    photos: await getReviewPhotos(semoId),
  }))
  const [selection, setSelection] = useState<{ photoId: number; choice: MomentChoice | null }>()
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const mountedRef = useRef(true)
  const toast = useToast()

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // 다시 조회하는 동안의 data는 이전 목록
  const stale = data?.round !== round
  const photo = data?.photos[0]

  // 확인할 사진이 없으면 바로 나감
  const empty = !!data && !stale && !photo
  useEffect(() => {
    if (empty) onDone()
  }, [empty, onDone])

  if (empty) return null
  if (error || !photo) return <StatusView error={error} onRetry={reload} />

  const choice = selection?.photoId === photo.photoId ? selection.choice : null
  // 다시 조회한 후보에서 빠진 Moment는 선택 해제
  const selected =
    choice === 'new' || photo.candidates.some((m) => m.momentId === choice) ? choice : null
  const busy = saving || stale

  const save = async () => {
    if (selected === null || stale || savingRef.current) return
    savingRef.current = true
    setSaving(true)
    try {
      const { remainingReviewCount } = await assignPhoto(
        photo.photoId,
        selected === 'new' ? { newMoment: true } : { momentId: selected },
      )
      if (!mountedRef.current) return
      if (remainingReviewCount === 0) {
        // 이동할 때까지 잠금 유지
        onDone()
        return
      }
      setRound((r) => r + 1)
    } catch (e) {
      if (!mountedRef.current) return
      toast.show(errorMessage(e))
      // 고른 Moment가 사라졌으면 후보를 다시 조회
      if (e instanceof ApiError && e.code === 'MOMENT_NOT_FOUND') setRound((r) => r + 1)
    }
    savingRef.current = false
    setSaving(false)
  }

  return (
    <div className="flex flex-1 flex-col px-6">
      <h2 className="mt-[60px] text-[26px] font-bold leading-[31px] text-black">
        이 사진은 어떤 순간인가요?
      </h2>
      <p className="mt-5 text-[14px] leading-[17px] text-black">Moment를 선택해주세요.</p>

      <div className="mt-[30px] h-[192px] shrink-0 overflow-hidden rounded-[15px] bg-skeleton">
        <img key={photo.photoId} src={photo.imageUrl} alt="" className="h-full w-full object-cover" />
      </div>
      <p className="mt-2 text-[12px] text-muted">
        {photo.takenAt ? formatPhotoDate(photo.takenAt) : '촬영 시각 없음'}
      </p>

      <p className="mt-[30px] text-[15px] font-semibold leading-[18px] text-black">
        함께 묶을 Moment 선택
      </p>
      <MomentPicker
        key={photo.photoId}
        className="mt-5 max-h-[234px] overflow-y-auto"
        candidates={photo.candidates}
        value={selected}
        onChange={(next) => !busy && setSelection({ photoId: photo.photoId, choice: next })}
      />

      <div className="mt-auto pb-[50px] pt-8">
        <Button
          variant="warning"
          disabled={selected === null || busy}
          aria-busy={busy}
          onClick={save}
        >
          {data?.photos.length === 1 ? '확인' : '다음'}
        </Button>
      </div>
      <Toast message={toast.message} />
    </div>
  )
}

export default function ReviewPhotosPage() {
  const { semoId = '' } = useParams<{ semoId: string }>()
  const [searchParams] = useSearchParams()
  const uploadId = searchParams.get('uploadId')
  const navigate = useNavigate()
  // 들어온 곳: 매칭 결과(uploadId 있음) 또는 세모 보기
  const donePath = uploadId ? matchingPath(semoId, uploadId) : semoPath(semoId)
  // 매칭 결과나 세모 보기 카드에서 들어왔으면 donePath 화면이 바로 아래에 있음
  const canGoBack = !!(useLocation().state as { canGoBack?: boolean } | null)?.canGoBack
  // 연달아 눌러도 한 번만 이동
  const leftRef = useRef(false)

  const leave = useCallback(() => {
    if (leftRef.current) return
    leftRef.current = true
    if (canGoBack) navigate(-1)
    else navigate(donePath, { replace: true })
  }, [canGoBack, donePath, navigate])

  return (
    <MobileLayout>
      <Header variant="back" title="사진 확인" onBack={leave} />
      <ReviewPhotos key={semoId} semoId={semoId} onDone={leave} />
    </MobileLayout>
  )
}
