import { useEffect, useRef, useState } from 'react'
import { ApiError, errorMessage } from '../../api/client'
import { getMoveTargets, movePhoto } from '../../api/move'
import { useApi } from '../../hooks/useApi'
import BottomSheet from '../common/BottomSheet'
import Button from '../common/Button'
import StatusView from '../common/StatusView'
import MomentPicker from '../semo/MomentPicker'

interface MoveMomentSheetProps {
  semoId: string
  momentId: string
  photoId: string
  onClose: () => void
  onMoved: (targetMomentId: number, fromMomentDeleted: boolean) => void
  onError: (message: string) => void
}

// 열 때마다 새로 마운트해야 목록을 다시 조회하고 선택이 초기화됨
export default function MoveMomentSheet({
  semoId,
  momentId,
  photoId,
  onClose,
  onMoved,
  onError,
}: MoveMomentSheetProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [moving, setMoving] = useState(false)
  const movingRef = useRef(false)
  const aliveRef = useRef(true)
  const moments = useApi(`move:${semoId}:${momentId}`, () => getMoveTargets(semoId, momentId))

  // 이동 중에 화면을 벗어나면 늦게 온 응답으로 화면을 옮기지 않음
  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const submit = async () => {
    if (selected === null || movingRef.current) return
    movingRef.current = true
    setMoving(true)
    try {
      const { fromMomentDeleted } = await movePhoto(photoId, selected)
      if (aliveRef.current) onMoved(selected, fromMomentDeleted)
    } catch (e) {
      if (!aliveRef.current) return
      onError(
        e instanceof ApiError && e.code === 'FORBIDDEN'
          ? '내가 올린 사진만 이동할 수 있어요.'
          : errorMessage(e),
      )
    }
  }

  return (
    <BottomSheet open onClose={() => !movingRef.current && onClose()} height={488}>
      <h2 className="absolute left-6 top-[70px] text-[20px] font-bold leading-[24px] text-black">
        다른 Moment로 이동
      </h2>
      <p className="absolute left-6 top-[106px] text-[11px] leading-[13px] text-placeholder">
        사진을 옮길 순간을 선택해 주세요.
      </p>

      <div className="absolute inset-x-6 top-[149px] h-[234px] overflow-y-auto [scrollbar-width:none]">
        {!moments.data ? (
          <StatusView error={moments.error} onRetry={moments.reload} />
        ) : moments.data.length === 0 ? (
          <p className="py-24 text-center text-[13px] text-subtle">
            옮길 수 있는 다른 Moment가 없어요.
          </p>
        ) : (
          <MomentPicker
            candidates={moments.data}
            value={selected}
            onChange={(choice) => setSelected(typeof choice === 'number' ? choice : null)}
            allowNew={false}
          />
        )}
      </div>

      <div className="absolute inset-x-6 top-[403px]">
        <Button disabled={selected === null || moving} aria-busy={moving} onClick={submit}>
          {moving ? '이동하는 중...' : '이동'}
        </Button>
      </div>
    </BottomSheet>
  )
}
