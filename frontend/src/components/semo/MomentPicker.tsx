import plusImg from '../../assets/icons/icon-plus.svg'
import type { MatchedMoment } from '../../types/matching'
import { formatMomentDateTimeShort } from '../../utils/moment'

export type MomentChoice = number | 'new'

interface MomentPickerProps {
  candidates: MatchedMoment[]
  value: MomentChoice | null
  onChange: (choice: MomentChoice | null) => void
  className?: string
  allowNew?: boolean
}

const itemClass = (selected: boolean) =>
  `flex h-[59px] w-full items-center gap-[15px] rounded-[14px] border bg-white py-[7px] pl-[7px] text-left ${
    selected ? 'border-primary-dark' : 'border-line'
  }`

export default function MomentPicker({
  candidates,
  value,
  onChange,
  className = '',
  allowNew = true,
}: MomentPickerProps) {
  const toggle = (choice: MomentChoice) => onChange(choice === value ? null : choice)

  return (
    <ul className={`flex flex-col gap-[5px] ${className}`}>
      {candidates.map((m) => (
        <li key={m.momentId}>
          <button
            type="button"
            aria-pressed={m.momentId === value}
            onClick={() => toggle(m.momentId)}
            className={itemClass(m.momentId === value)}
          >
            {m.thumbnailUrl ? (
              <img src={m.thumbnailUrl} alt="" className="h-[45px] w-[45px] shrink-0 rounded-[10px] object-cover" />
            ) : (
              <div className="h-[45px] w-[45px] shrink-0 rounded-[10px] bg-skeleton" />
            )}
            <div className="flex flex-col gap-[9px]">
              <p className="text-[14px] font-bold leading-[17px] text-black">{m.name}</p>
              <div className="flex gap-4 whitespace-nowrap text-[11px] leading-[13px] text-black">
                <span>{formatMomentDateTimeShort(m.startAt)}</span>
                <span>{m.photoCount}장</span>
                <span>{m.participantCount}명</span>
              </div>
            </div>
          </button>
        </li>
      ))}
      {allowNew && (
        <li>
          <button
            type="button"
            aria-pressed={value === 'new'}
            onClick={() => toggle('new')}
            className={itemClass(value === 'new')}
          >
            <div className="flex h-[45px] w-[45px] shrink-0 items-center justify-center rounded-[10px] bg-surface">
              <img src={plusImg} alt="" className="h-[23px] w-[23px]" />
            </div>
            <p className="text-[14px] font-bold leading-[17px] text-black">새 Moment로 넣기</p>
          </button>
        </li>
      )}
    </ul>
  )
}
