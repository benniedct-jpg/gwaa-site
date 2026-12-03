import { BedDouble, Bone, CalendarCheck, QrCode } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';

// ③ 멤버십 — 핵심 혜택 3개 + 연회비. 금액 절약 주장은 하지 않는다(근거 확인 전).
const BENEFITS = [
  {
    icon: BedDouble,
    title: '호텔·리조트 회원가',
    desc: '세인트존스·인터불고 호텔과 휘닉스파크를 회원가로 이용해요.',
  },
  {
    icon: Bone,
    title: '사료 할인',
    desc: '나투어리베의 인섹트도그·요세라·레오나르도 사료를 할인된 가격에 만나요.',
  },
  {
    icon: CalendarCheck,
    title: '협회 행사 먼저',
    desc: '행사 신청이 열리면 회원에게 먼저 알려 드려요.',
  },
];

export default function MembershipBlock() {
  return (
    <Section id="membership">
      <SectionHeader
        eyebrow="메이트쉽 멤버십"
        title="한 번 가입하면 1년 내내 회원가로"
        desc="강원 제휴 호텔·리조트와 사료 브랜드, 협회 행사를 회원 혜택으로 이용할 수 있어요."
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-6">
        <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          {BENEFITS.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-4 rounded-xl border border-line bg-white p-5 sm:flex-col lg:flex-row lg:items-center lg:gap-5 lg:px-6">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-deep">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-heading text-card font-extrabold tracking-[-0.02em] text-ink">{title}</h3>
                <p className="mt-1 text-body leading-relaxed text-pretty text-ink-soft">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-col justify-between gap-6 rounded-xl bg-teal-deep p-6 text-white md:p-8">
          <div>
            <p className="text-sm font-bold text-white/80">연회비</p>
            <p className="mt-1 font-heading text-[40px] leading-none font-black tracking-[-0.03em]">
              120,000<span className="ml-1 text-xl font-bold">원</span>
            </p>
            <p className="mt-4 flex items-start gap-2 text-body leading-relaxed text-white/90">
              <QrCode className="mt-0.5 size-5 shrink-0" aria-hidden />
              가입 후 휴대폰 회원증(QR)을 제휴처에 보여 주면 회원 혜택을 받을 수 있어요.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <ActionLink href="/mateship#join" variant="light">멤버십 가입하기</ActionLink>
            <ActionLink href="/mateship#benefits" variant="ghost-light">혜택 전체 보기</ActionLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
