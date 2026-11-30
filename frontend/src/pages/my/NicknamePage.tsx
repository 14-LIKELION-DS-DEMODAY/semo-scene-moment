import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/client'
import { updateDefaultNickname } from '../../api/guest'
import { getMe } from '../../api/home'
import infoIcon from '../../assets/icons/icon-info.svg'
import Button from '../../components/common/Button'
import Header from '../../components/common/Header'
import Input from '../../components/common/Input'
import Toast from '../../components/common/Toast'
import InfoCard from '../../components/my/InfoCard'
import CharCounter from '../../components/semo/CharCounter'
import { useApi } from '../../hooks/useApi'
import { useToast } from '../../hooks/useToast'
import MobileLayout from '../../layouts/MobileLayout'

const NICKNAME_MAX = 10
const REDIRECT_DELAY = 1000

function saveErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.code === 'NETWORK_ERROR') {
    return '서버에 연결할 수 없어요. 네트워크를 확인하고 다시 시도해주세요.'
  }
  // INVALID_INPUT은 서버 문구에 이유가 담겨 있음
  return errorMessage(error)
}

export default function NicknamePage() {
  const navigate = useNavigate()
  // null: 아직 직접 입력하지 않음 → 현재 닉네임을 보여줌
  const [typed, setTyped] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [saved, setSaved] = useState(false)
  const submittingRef = useRef(false)
  const toast = useToast(2500)
  // 조회에 실패해도 직접 입력해서 저장할 수 있음
  const { data: me, error: loadError } = useApi('me', getMe)

  const current = me?.defaultNickname ?? ''
  const nickname = typed ?? current
  const trimmed = nickname.trim()
  const isLoading = !me && !loadError
  const canSave = !isLoading && trimmed !== '' && trimmed !== current && !submitting && !saved
  const error =
    trimmed === '' && (touched || typed !== null) ? '사용할 닉네임을 입력해주세요.' : undefined

  // 토스트를 잠깐 보여준 뒤 이동. 그 전에 화면을 벗어나면 이동하지 않음
  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => navigate('/my', { replace: true }), REDIRECT_DELAY)
    return () => clearTimeout(timer)
  }, [saved, navigate])

  const submit = async () => {
    if (!canSave || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    try {
      await updateDefaultNickname(trimmed)
      setSaved(true)
      toast.show('기본 닉네임을 변경했어요.')
    } catch (e) {
      toast.show(saveErrorMessage(e))
      submittingRef.current = false
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <MobileLayout>
      <Header variant="back" title="마이페이지" />
      <form
        className="flex flex-1 flex-col px-6"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <h2 className="mt-[60px] text-[26px] font-bold leading-[31px] text-black">
          기본 닉네임 변경
        </h2>

        <div className="mt-[70px]">
          <Input
            label="기본 닉네임"
            placeholder="예: 여진"
            maxLength={NICKNAME_MAX}
            value={nickname}
            disabled={isLoading}
            readOnly={submitting || saved}
            onChange={(e) => setTyped(e.target.value)}
            onBlur={() => setTouched(true)}
            error={isLoading ? undefined : error}
          />
          {(isLoading || !error) && <CharCounter length={nickname.length} max={NICKNAME_MAX} />}
        </div>

        <div className="mt-[48px]">
          <InfoCard icon={infoIcon} title="이렇게 적용됩니다." tinted>
            <ul className="list-disc pl-[18px] leading-6">
              <li>새로 참여하는 세모에서 기본으로 사용돼요.</li>
              <li>기존 세모에 표시된 닉네임은 그대로 남아 있어요.</li>
              <li>세모에 참여할 때 별도로 변경할 수 있어요.</li>
            </ul>
          </InfoCard>
        </div>

        <div className="mt-auto pb-[50px] pt-8">
          <Button type="submit" disabled={!canSave} aria-busy={submitting}>
            {submitting ? '저장하는 중...' : '저장'}
          </Button>
        </div>
      </form>
      <Toast message={toast.message} />
    </MobileLayout>
  )
}
