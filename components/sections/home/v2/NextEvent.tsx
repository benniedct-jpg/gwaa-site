/* eslint-disable @next/next/no-img-element -- 행사 이미지는 관리자가 올린 Supabase 원격 URL이라 next/image 대상이 아님 */
import Link from 'next/link';
import { CalendarDays, MapPin, BellRing } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';
import { ddayFrom, effectiveStatus } from '@/lib/eventStatus';
import type { EventCard } from '@/types';

import { KAKAO_CHANNEL_URL } from '@/lib/links';
export { KAKAO_CHANNEL_URL };

const firstSentence = (s?: string) => (s || '').split(/[.\n]/)[0].trim();
const regionOf = (loc?: string) => {
  const parts = (loc || '').split('·').map((v) => v.trim()).filter(Boolean);
  return parts[parts.length - 1] || '';
};

// ② 다음 행사 — 임박 행사 1개를 크게. 없으면 작은 안내 + 소식 받기.
export default function NextEvent({ event }: { event: EventCard | null }) {
  if (!event) {
    return (
      <Section id="next-event" tone="surface">
        <div className="flex flex-col gap-6 rounded-xl border border-line bg-white p-6 md:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-deep">
              <BellRing className="size-6" aria-hidden />
            </span>
            <div>
              <p className="mb-1 text-sm font-bold text-teal-deep">다음 행사</p>
              <h2 className="font-heading text-card font-extrabold tracking-[-0.02em] text-balance break-keep text-ink">다음 행사를 준비하고 있어요</h2>
              <p className="mt-2 text-base leading-relaxed text-pretty text-ink-soft">
                카카오톡 채널을 추가하면 새 행사 소식을 받아 볼 수 있어요.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
            <ActionLink href={KAKAO_CHANNEL_URL} variant="kakao" external>카카오톡 채널 추가하고 소식 받기</ActionLink>
            <ActionLink href="/events#archive" variant="secondary">지난 행사 보기</ActionLink>
          </div>
        </div>
      </Section>
    );
  }

  const href = `/events/${event.id ?? event.order}`;
  const img = event.imageData || event.images?.[0] || null;
  const dday = ddayFrom(event);
  const live = effectiveStatus(event) === 'live';
  const badge = live ? '진행 중' : dday == null ? '' : dday > 0 ? `D-${dday}` : dday === 0 ? '오늘' : '';
  const summary = firstSentence(event.desc) || event.benefit;

  return (
    <Section id="next-event" tone="surface">
      <SectionHeader
        eyebrow="다음 행사"
        title="곧 만나요"
        action={<ActionLink href="/events" variant="text">전체 행사 보기 →</ActionLink>}
      />
      <Link
        href={href}
        className="group grid overflow-hidden rounded-xl border border-line bg-white transition-shadow duration-200 hover:shadow-lg md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="relative flex aspect-[4/3] items-center justify-center bg-teal-tint md:aspect-auto md:min-h-[360px]">
          {img ? (
            <img src={img} alt={event.title} loading="lazy" className="h-full max-h-[440px] w-full object-contain" />
          ) : (
            <CalendarDays className="size-14 text-teal" aria-hidden />
          )}
          {badge && (
            <span className="absolute top-4 left-4 rounded-full bg-orange-hover px-3 py-1 text-sm font-bold text-white">{badge}</span>
          )}
        </div>
        <div className="flex flex-col justify-center gap-4 p-6 md:p-10">
          <h3 className="font-heading text-[clamp(22px,2.4vw,30px)] leading-snug font-extrabold tracking-[-0.03em] text-balance text-ink group-hover:text-teal-deep">
            {event.title}
          </h3>
          {summary && <p className="text-base leading-relaxed text-pretty text-ink-soft">{summary}</p>}
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-soft">
            {event.date && (
              <li className="flex items-center gap-1.5"><CalendarDays className="size-4 text-teal-deep" aria-hidden />{event.date}</li>
            )}
            {event.loc && (
              <li className="flex items-center gap-1.5"><MapPin className="size-4 text-teal-deep" aria-hidden />{regionOf(event.loc) || event.loc}</li>
            )}
          </ul>
          <span className="mt-2 inline-flex min-h-12 w-fit items-center rounded-full bg-teal-hover px-6 text-body font-bold text-white">
            {event.ctaText?.replace(/\s*→\s*$/, '') || '자세히 보기'} →
          </span>
        </div>
      </Link>
    </Section>
  );
}
