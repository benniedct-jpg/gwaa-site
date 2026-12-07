'use client';

import { useState } from 'react';
import Link from 'next/link';
import { optimizedSrc } from '@/lib/utils';
import { useGWAADB } from '@/hooks/useGWAADB';
import { STORES } from '@/lib/db/gwaaDB';
import type { ArchiveEvent, EventCard } from '@/types';
import type { EventCategory } from '@/lib/events/meta';
import { buildEventItems, type EventItem } from '@/lib/events/items';

// /events 목록과 상세(/events/N, /events/archive/N)가 함께 쓰는 조각들 — 머리(분류·연도·지역), 꼬리(다른 행사·알림·목록)

export const CAT_STYLE: Record<EventCategory, string> = {
  축제: 'bg-teal-tint text-teal-deep',
  교육: 'bg-white text-ink-soft ring-1 ring-line',
  '여름 시즌': 'bg-[#e8f3ff] text-[#1d4f91]',
  공익: 'bg-orange-tint text-orange-hover',
};

/** 현장 사진은 꽉 채우고, 포스터만 있으면 색 맞춘 배경 위에 통째로 담는다 */
export function Cover({ item }: { item: EventItem }) {
  if (item.cover) {
    return (
      <img
        src={optimizedSrc(item.cover, 640)}
        alt=""
        loading="lazy"
        className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
      />
    );
  }
  if (!item.poster) return <div className="absolute inset-0 bg-gradient-to-br from-teal-tint to-[#bff3ec]" />;
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[#eef0f2]">
      <div
        aria-hidden
        className="absolute inset-0 scale-[1.4] bg-cover bg-center opacity-50 blur-[30px] saturate-150"
        style={{ backgroundImage: `url(${optimizedSrc(item.poster, 64)})` }}
      />
      <img
        src={optimizedSrc(item.poster, 640)}
        alt=""
        loading="lazy"
        className="relative max-h-[86%] max-w-[80%] rounded-md object-contain shadow-[0_6px_22px_rgba(0,0,0,0.22)]"
      />
    </div>
  );
}

export function EventCardLink({ item }: { item: EventItem }) {
  return (
    <Link href={item.href} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-line">
        <Cover item={item} />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CAT_STYLE[item.category]}`}>{item.category}</span>
        <span className="text-xs text-muted tabular-nums">{item.year} · {item.region}</span>
      </div>
      <h3 className="mt-1.5 line-clamp-2 text-[15px] leading-snug font-bold break-keep text-ink group-hover:text-teal-deep md:text-base">
        {item.title}
      </h3>
    </Link>
  );
}

export function AlertSignup({ id }: { id: string }) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || sending) return;
    setSending(true);
    try {
      await fetch('/api/data/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), created_at: new Date().toISOString() }),
      });
    } catch {}
    setSending(false);
    setDone(true);
    setEmail('');
  };

  if (done) {
    return <p role="status" className="text-base font-bold text-teal-deep">신청했어요. 다음 행사 소식을 전해드릴게요!</p>;
  }
  return (
    <form onSubmit={subscribe} className="flex w-full gap-2 md:max-w-[440px]">
      <label htmlFor={id} className="sr-only">이메일 주소</label>
      <input
        id={id}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="이메일 주소"
        className="min-h-12 min-w-0 flex-1 rounded-full border border-[#d1d5db] bg-white px-5 text-base outline-none focus:border-teal"
      />
      <button
        type="submit"
        disabled={sending}
        className="min-h-12 shrink-0 cursor-pointer rounded-full bg-teal-hover px-6 text-base font-bold whitespace-nowrap text-white transition-colors hover:bg-teal-deep disabled:opacity-60"
      >
        알림 신청
      </button>
    </form>
  );
}

/** 상세 머리 — 사진 위 공통 표기: 목록으로 · 분류 · 연도 · 지역 */
export function DetailBack() {
  return (
    <Link
      href="/events#archive"
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-black/50 px-4 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-black/70"
    >
      ← 행사 목록
    </Link>
  );
}

export function DetailTags({ category, year, region }: { category: EventCategory; year?: number; region?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-ink">{category}</span>
      {(year || region) && (
        <span className="text-sm font-semibold text-white/90 tabular-nums">{[year, region].filter(Boolean).join(' · ')}</span>
      )}
    </div>
  );
}

/** 상세 꼬리 — 같은 분류의 다른 행사 3개 + 다음 행사 알림 + 목록으로 */
export function DetailFooter({ selfKey, category }: { selfKey: string; category: EventCategory }) {
  const { data: events } = useGWAADB<EventCard>(STORES.EVENT);
  const { data: archives } = useGWAADB<ArchiveEvent>(STORES.ARCHIVE);
  const items = buildEventItems(events, archives).filter((i) => i.key !== selfKey);
  const related = [...items.filter((i) => i.category === category), ...items.filter((i) => i.category !== category)].slice(0, 3);

  return (
    <section className="border-t border-line bg-surface px-5 py-14 md:px-10 md:py-20 lg:px-15">
      <div className="mx-auto w-full max-w-[1200px]">
        {related.length > 0 && (
          <>
            <h2 className="font-heading text-[clamp(22px,2.4vw,30px)] leading-tight font-extrabold tracking-[-0.03em] text-ink">
              {category} 기록 더 보기
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-5">
              {related.map((it, i) => (
                <li key={it.key} className={i === 2 ? 'hidden md:block' : undefined}>
                  <EventCardLink item={it} />
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-10 flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)] md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <p className="text-lg font-extrabold text-ink">다음 만남을 기다려 주세요</p>
            <p className="mt-1 text-base text-ink-soft">다음 행사가 열리면 가장 먼저 알려드릴게요.</p>
          </div>
          <AlertSignup id={`alert-${selfKey}`} />
        </div>
        <Link href="/events#archive" className="mt-8 inline-flex min-h-11 items-center rounded-full border border-line bg-white px-6 text-base font-bold text-ink-soft hover:border-ink-soft">
          ← 전체 행사 보기
        </Link>
      </div>
    </section>
  );
}
