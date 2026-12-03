import Link from 'next/link';
import { BedDouble, Bone, Handshake, Mountain } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';
import type { MateshipPartner } from '@/types';

// 수현 확인(2026-12-03): 실제 제휴처는 아래 네 곳. DB(mateship_partners)에 남은 나머지 항목은 홈에 노출하지 않는다.
// 상세 페이지 링크는 DB 이름과 맞춰 찾고, 없으면 메이트쉽 제휴처 목록으로 보낸다.
const CONFIRMED = [
  { match: '세인트존스', name: '세인트존스 호텔', meta: '강릉 · 호텔', icon: BedDouble },
  { match: '인터불고', name: '인터불고 호텔', meta: '원주 · 호텔', icon: BedDouble },
  { match: '휘닉스', name: '휘닉스파크', meta: '평창 · 리조트', icon: Mountain },
  { match: '나투어리베', name: '나투어리베', meta: '사료 · 인섹트도그·요세라·레오나르도 등', icon: Bone },
];

// ⑤ 함께하는 곳 — 확인된 제휴처 + 업체·기업 참여 버튼.
export default function PartnersStrip({ partners }: { partners: MateshipPartner[] }) {
  const list = CONFIRMED.map((c) => {
    const hit = partners.find((p) => p.name?.replace(/\s/g, '').includes(c.match));
    return { ...c, href: hit?.id ? `/mateship/${hit.id}` : '/mateship#partners' };
  });

  return (
    <Section id="partners">
      <SectionHeader
        eyebrow="함께하는 곳"
        title="회원가로 만나는 제휴처"
        desc="강릉 세인트존스 호텔, 원주 인터불고 호텔, 평창 휘닉스파크에서 휴대폰 QR 회원증을 보여 주세요. 나투어리베 사료도 회원가로 이용해요."
        action={<ActionLink href="/mateship#partners" variant="text">제휴처 전체 보기 →</ActionLink>}
      />

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.map(({ name, meta, href, icon: Icon }) => (
          <li key={name}>
            <Link
              href={href}
              className="flex h-full items-center gap-4 rounded-lg border border-line bg-white px-5 py-4 transition-colors duration-200 hover:border-teal"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-deep">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-base font-bold break-keep text-ink">{name}</span>
                <span className="mt-0.5 block text-sm break-keep text-muted">{meta}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-5 rounded-xl bg-orange-tint p-6 md:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-orange-hover">
            <Handshake className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="font-heading text-card font-extrabold tracking-[-0.02em] text-ink">우리 가게도 회원사로 함께해요</h3>
            <p className="mt-1 text-body leading-relaxed text-pretty text-ink-soft">
              반려동물을 반기는 가게라면 회원사로, 기업이라면 협찬으로 함께할 수 있어요.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
          <ActionLink href="/partners">회원사 신청</ActionLink>
          <ActionLink href="/partners?tab=sponsor" variant="secondary">협찬 문의</ActionLink>
        </div>
      </div>
    </Section>
  );
}
