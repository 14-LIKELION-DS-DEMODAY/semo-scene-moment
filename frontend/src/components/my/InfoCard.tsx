import type { ReactNode } from 'react'

interface InfoCardProps {
  icon: string
  title: string
  tinted?: boolean
  children: ReactNode
}

export default function InfoCard({ icon, title, tinted = false, children }: InfoCardProps) {
  return (
    <section
      className={`rounded-[18px] border border-line px-[19px] pt-[19px] pb-[19px] ${tinted ? 'bg-[#fafcfd]' : 'bg-white'}`}
    >
      <div className="flex items-center gap-[14px]">
        <img src={icon} alt="" className="shrink-0" />
        <h3 className="text-[14px] font-semibold leading-[17px] text-black">{title}</h3>
      </div>
      <div className="mt-[10px] text-[12px] leading-5 text-subtle">{children}</div>
    </section>
  )
}
