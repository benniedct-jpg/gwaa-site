import Link from 'next/link';
import { Store, Handshake } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';
import type { MateshipPartner } from '@/types';

const MAX = 12;

// ⑤ 함께하는 곳 — 제휴처(회원사) 목록 + 업체·기업 참여 버튼.
export default function PartnersStrip({ partners }: { partners: MateshipPartner[] }) {
  const list = [...partners].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).slice(0, MAX);

  return (
    <Section id="partners">
      <SectionHeader
        eyebrow="함께하는 곳"
        title="회원 혜택을 주는 제휴처"
        desc="강원의 숙박·식당부터 사료·펫케어 브랜드까지, 회원증을 보여 주면 혜택을 받을 수 있어요."
        action={<ActionLink href="/mateship#partners" variant="text">제휴처 전체 보기 →</ActionLink>}
      />

      {list.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((p, i) => {
            const meta = [p.region && p.region !== '-' ? p.region : '', p.type].filter(Boolean).join(' · ');
            return (
              <li key={p.id ?? p.name} className={i >= 6 ? 'hidden sm:block' : undefined}>
                <Link
                  href={p.id ? `/mateship/${p.id}` : '/mateship#partners'}
                  className="flex h-full items-center gap-3 rounded-lg border border-line bg-white px-4 py-3.5 transition-colors duration-200 hover:border-teal"
                >
                  <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-surface text-muted sm:flex">
                    <Store className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-body leading-snug font-bold break-keep text-ink">{p.name}</span>
                    {meta && <span className="block truncate text-xs text-muted">{meta}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8 flex flex-col gap-5 rounded-xl bg-orange-tint p-6 md:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-orange-hover">
            <Handshake className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="font-heading text-card font-extrabold tracking-[-0.02em] text-ink">우리 가게도 회원사로 함께해요</h3>
            <p className="mt-1 text-body leading-relaxed text-pretty text-ink-soft">
              반려동물을 반기는 가게라면 회원사로, 행사를 함께 만들 기업이라면 협찬으로 함께할 수 있어요.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
          <ActionLink href="/partners">회원사 신청하기</ActionLink>
          <ActionLink href="/partners?tab=sponsor" variant="secondary">기업 협찬 문의</ActionLink>
        </div>
      </div>
    </Section>
  );
}
