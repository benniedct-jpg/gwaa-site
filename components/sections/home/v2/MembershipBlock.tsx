import { BedDouble, Bone, CalendarCheck, QrCode } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';

// ③ 멤버십 — 핵심 혜택 3개 + 연회비. 금액 절약 주장은 하지 않는다(근거 확인 전).
const BENEFITS = [
  {
    icon: BedDouble,
    title: '호텔·리조트 회원가',
    desc: '세인트존스·인터불고 호텔과 휘닉스파크 회원가를 이용해요.',
  },
  {
    icon: Bone,
    title: '사료 브랜드 회원가',
    desc: '나투어리베 사료를 회원가로 이용해요.',
  },
  {
    icon: CalendarCheck,
    title: '행사 먼저 안내',
    desc: '협회 행사 신청이 열리면 먼저 알려 드려요.',
  },
];

export default function MembershipBlock() {
  return (
    <Section id="membership">
      <SectionHeader
        eyebrow="메이트쉽 멤버십"
        title="강원에서 같이 누리는 회원 혜택"
        desc="제휴처 회원가와 협회 행사 우선 안내, 휴대폰 QR 회원증을 이용해요."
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
              연회비는 120,000원이에요. 휴대폰 QR 회원증을 제휴처에 보여 주세요.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <ActionLink href="/mateship#join" variant="light">메이트쉽 가입하기</ActionLink>
            <ActionLink href="/mateship#benefits" variant="ghost-light">혜택 전체 보기</ActionLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
