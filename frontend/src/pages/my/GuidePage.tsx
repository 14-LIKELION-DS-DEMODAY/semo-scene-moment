import chatIcon from '../../assets/icons/icon-chat-teardrop.svg'
import clockIcon from '../../assets/icons/icon-clock.svg'
import imageIcon from '../../assets/icons/icon-image-square.svg'
import lockIcon from '../../assets/icons/icon-lock.svg'
import Header from '../../components/common/Header'
import InfoCard from '../../components/my/InfoCard'
import MobileLayout from '../../layouts/MobileLayout'

const GUIDES = [
  {
    icon: lockIcon,
    title: '사진은 누가 볼 수 있나요?',
    lines: [
      '세모의 초대 링크를 받은 사람은 참여 후 사진을 볼 수 있어요.',
      '링크 공유에 유의해 주세요.',
    ],
  },
  {
    icon: clockIcon,
    title: '촬영 정보는 어떻게 사용되나요?',
    lines: [
      '사진의 날짜·시간을 기준으로 순간을 묶어요.',
      '위치 정보는 보조 매칭에만 사용하고 공개하지 않아요.',
    ],
  },
  {
    icon: chatIcon,
    title: '좋아요와 댓글은 누가 볼 수 있나요?',
    lines: ['같은 세모에 참여한 사람들만', '사진에 남긴 좋아요와 댓글을 함께 확인할 수 있어요.'],
  },
  {
    icon: imageIcon,
    title: '올린 사진을 삭제할 수 있나요?',
    lines: [
      '내가 올린 사진은 이동하거나 삭제할 수 있어요.',
      '삭제하면 다른 참여자의 화면에서도 사라져요.',
    ],
  },
]

export default function GuidePage() {
  return (
    <MobileLayout>
      <Header variant="back" title="마이페이지" />
      <div className="px-6 pb-[50px]">
        <h2 className="mt-[60px] text-[26px] font-bold leading-[31px] text-black">
          사진 공개 범위 및 이용 안내
        </h2>

        <div className="mt-[40px] flex flex-col gap-5">
          {GUIDES.map(({ icon, title, lines }) => (
            <InfoCard key={title} icon={icon} title={title}>
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </InfoCard>
          ))}
        </div>
      </div>
    </MobileLayout>
  )
}
