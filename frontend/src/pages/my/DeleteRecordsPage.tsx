import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import imageIcon from '../../assets/icons/icon-image-square.svg'
import infoIcon from '../../assets/icons/icon-info.svg'
import Button from '../../components/common/Button'
import ConfirmModal from '../../components/common/ConfirmModal'
import Header from '../../components/common/Header'
import InfoCard from '../../components/my/InfoCard'
import MobileLayout from '../../layouts/MobileLayout'
import { clearDeviceRecords } from '../../utils/deviceRecords'

export default function DeleteRecordsPage() {
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const deleteRecords = () => {
    clearDeviceRecords()
    navigate('/', { replace: true })
  }

  return (
    <MobileLayout>
      <Header variant="back" title="마이페이지" />
      <div className="flex flex-1 flex-col px-6">
        <h2 className="mt-[60px] text-[26px] font-bold leading-[31px] text-black">
          이 기기에서의 기록 모두 삭제
        </h2>

        <div className="mt-[40px] flex flex-col gap-5">
          <InfoCard icon={infoIcon} title="삭제되는 정보" tinted>
            <ul className="list-disc pl-[18px] leading-6">
              <li>이 기기에 저장된 기본 닉네임</li>
              <li>참여 중인 세모 목록 및 최근 방문 기록</li>
              <li>이 기기의 세모 참여 식별 정보</li>
            </ul>
          </InfoCard>
          <InfoCard icon={imageIcon} title="업로드된 사진이 함께 삭제되지 않아요.">
            <p>내가 올린 사진은 사진은 그대로 유지되며,</p>
            <p>다른 참여자도 계속 볼 수 있어요.</p>
          </InfoCard>
        </div>

        <div className="mt-auto pb-[50px] pt-8">
          <Button className="bg-danger!" onClick={() => setConfirmOpen(true)}>
            삭제
          </Button>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="모든 기록을 삭제하겠습니까?"
        description={'이 기기의 참여 기록이 삭제됩니다.\n사진을 관리할 권한을 복구할 수 없습니다.'}
        confirmLabel="삭제"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={deleteRecords}
      />
    </MobileLayout>
  )
}
