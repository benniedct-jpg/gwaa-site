'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { yearsRunning } from '@/lib/gwaa';
import { useGWAADB } from '@/hooks/useGWAADB';
import { STORES } from '@/lib/db/gwaaDB';
import { EventCard, ArchiveEvent } from '@/types';
import Badge from '@/components/ui/Badge';
import { effectiveStatus, pickFlagship, ddayFrom } from '@/lib/eventStatus';
import { buildPastItems } from '@/lib/pastEvents';
import { optimizedSrc } from '@/lib/utils';
import {
  CATEGORIES, EVENT_META, EVENTS_HERO_PHOTO, HIGHLIGHT_KEYS,
  displayTitle, guessCategory, guessRegion, type EventCategory,
} from '@/lib/events/meta';

// /events 목록 (2026-12 개편): 첫 화면 → 다음 행사(없으면 알림 신청) → 분류별 하이라이트 → 전체 기록(연도·분류 필터)
// 문구: 코덱스(작업기록/codex-이벤트목록-문구.md). 첫 화면은 애니메이션 없이 바로 보인다.

const CAT_STYLE: Record<EventCategory, string> = {
  축제: 'bg-teal-tint text-teal-deep',
  교육: 'bg-white text-ink-soft ring-1 ring-line',
  '여름 시즌': 'bg-[#e8f3ff] text-[#1d4f91]',
  공익: 'bg-orange-tint text-orange-hover',
};

type Item = {
  key: string; href: string; title: string; year: number; sort: string; order: number;
  region: string; category: EventCategory; cover?: string; poster?: string | null;
};

const SECTION = 'px-5 md:px-10 lg:px-15';
const INNER = 'mx-auto w-full max-w-[1200px]';

/** 현장 사진은 꽉 채우고, 포스터만 있으면 색 맞춘 배경 위에 통째로 담는다 */
function Cover({ item }: { item: Item }) {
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

function AlertSignup({ id }: { id: string }) {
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

function UpcomingCard({ ev }: { ev: EventCard }) {
  const status = effectiveStatus(ev);
  const d = ddayFrom(ev);
  const dLabel = d == null ? '' : d > 0 ? `D-${d}` : d === 0 ? 'TODAY' : '';
  const cta = ev.ctaText?.includes('예약') ? '예약하기 →' : !ev.link && status === 'upcoming' ? '오픈 알림 받기 →' : '자세히 보기 →';
  return (
    <Link href={`/events/${ev.id ?? ev.order}`} className="group block overflow-hidden rounded-2xl border border-line bg-white md:flex">
      <div className="relative flex items-center justify-center bg-gradient-to-br from-teal-tint to-[#d6f5f1] md:w-[44%] md:shrink-0 md:p-5">
        {ev.imageData
          ? <img src={optimizedSrc(ev.imageData, 828)} alt={ev.title} className="block max-h-[460px] w-full object-contain md:max-h-[420px] md:w-auto md:rounded-lg" />
          : <div className="aspect-video w-full bg-gradient-to-br from-teal to-teal-hover" />}
        <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
          {status === 'upcoming' && dLabel && <span className="rounded-full bg-orange px-3 py-1 text-sm font-bold text-white">{dLabel}</span>}
          <Badge variant={status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center p-5 md:p-10">
        <p className="text-sm font-bold text-teal-deep">다가오는 행사</p>
        <h3 className="mt-2 font-heading text-[clamp(22px,2.6vw,34px)] leading-tight font-extrabold tracking-[-0.02em] break-keep text-ink">{ev.title}</h3>
        <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold text-teal-deep">
          {ev.date && <span className="rounded-full bg-teal-tint px-3 py-1.5">{ev.date}</span>}
          {ev.loc && <span className="rounded-full bg-teal-tint px-3 py-1.5">{guessRegion(ev.loc) || ev.loc}</span>}
          {ev.benefit && <span className="rounded-full bg-orange-tint px-3 py-1.5 text-orange-hover">{ev.benefit}</span>}
        </div>
        <span className="mt-5 self-start rounded-full bg-teal-hover px-6 py-3 text-base font-bold text-white">{cta}</span>
      </div>
    </Link>
  );
}

export default function EventsContent({
  initialEvents,
  initialArchives,
}: {
  initialEvents?: EventCard[];
  initialArchives?: ArchiveEvent[];
}) {
  const { data: events } = useGWAADB<EventCard>(STORES.EVENT, initialEvents);
  const { data: archives } = useGWAADB<ArchiveEvent>(STORES.ARCHIVE, initialArchives);
  const [year, setYear] = useState<number | 'all'>('all');
  const [cat, setCat] = useState<EventCategory | 'all'>('all');

  const flagship = pickFlagship(events);
  const upcoming = [
    ...(flagship ? [flagship] : []),
    ...events.filter((e) => e !== flagship && effectiveStatus(e) !== 'ended'),
  ];

  const items: Item[] = useMemo(
    () =>
      buildPastItems(events, archives)
        .map((p) => {
          const m = EVENT_META[p.key];
          const sort = m?.sort ?? p.sortKey;
          return {
            key: p.key,
            href: p.href,
            title: m?.title ?? displayTitle(p.title),
            year: Number(sort.slice(0, 4)) || p.year,
            sort,
            order: p.order,
            region: m?.region ?? guessRegion(p.loc),
            category: m?.category ?? guessCategory(p.title),
            cover: m?.cover,
            poster: p.thumb,
          };
        })
        .sort((a, b) => (b.sort !== a.sort ? (b.sort > a.sort ? 1 : -1) : a.order - b.order)),
    [events, archives],
  );

  const highlights = CATEGORIES.map(
    (c) => items.find((it) => it.key === HIGHLIGHT_KEYS[c]) ?? items.find((it) => it.category === c && it.cover),
  ).filter((x): x is Item => Boolean(x));

  const years = [...new Set(items.map((i) => i.year))].sort((a, b) => b - a);
  const shown = items.filter((i) => (year === 'all' || i.year === year) && (cat === 'all' || i.category === cat));

  const filterBtn = (active: boolean) =>
    `min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold whitespace-nowrap transition-colors ${
      active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-soft hover:border-ink-soft'
    }`;

  return (
    <>
      {/* ── 첫 화면 ─────────────────────────────────────────────── */}
      <section className={`${SECTION} border-b border-line bg-white pt-20 pb-12 md:pt-32 md:pb-16`}>
        <div className={`${INNER} grid items-center gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12`}>
          <div>
            <p className="mb-3 text-sm font-bold tracking-[0.12em] text-teal-deep">EVENTS</p>
            <h1 className="font-heading text-[clamp(32px,3.6vw,52px)] leading-[1.15] font-black tracking-[-0.035em] break-keep text-ink">
              <span className="inline-block">해마다 이어온 만남,</span>
              <br />
              <span className="inline-block text-teal-hover">반려인과 함께해요</span>
            </h1>
            <p className="mt-5 max-w-[440px] text-body-lg leading-relaxed break-keep text-ink-soft">
              2021년부터 해마다 이어온 행사, 누적 4만 명+가 함께했어요.
            </p>
            <dl className="mt-8 grid max-w-[440px] grid-cols-3 divide-x divide-line border-y border-line">
              {[
                { v: `${yearsRunning()}년째`, l: '해마다 이어온 행사' },
                { v: '4만 명+', l: '누적 참가자' },
                { v: '7곳', l: '함께한 지역' },
              ].map((s) => (
                <div key={s.l} className="px-3 py-4 first:pl-0">
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="font-heading text-[clamp(22px,2.4vw,30px)] font-black tracking-[-0.02em] text-teal-deep tabular-nums">{s.v}</dd>
                  <dd aria-hidden className="mt-1 text-xs text-muted">{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <figure className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-line">
            <img
              src={optimizedSrc(EVENTS_HERO_PHOTO, 1080)}
              alt="2025 가평군 반려동물 문화축제 「활짝펫」 현장에 모인 보호자와 반려견들"
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover"
            />
            <figcaption className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
              2025 가평 「활짝펫」
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ── 다음 행사 ───────────────────────────────────────────── */}
      <section id="upcoming" className={`${SECTION} scroll-mt-20 border-b border-line bg-surface py-12 md:py-16`}>
        <div className={INNER}>
          {upcoming.length > 0 ? (
            <div className="flex flex-col gap-5">
              {upcoming.map((ev) => <UpcomingCard key={ev.id ?? ev.order} ev={ev} />)}
              <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 md:flex-row md:items-center md:justify-between md:p-6">
                <p className="text-base font-bold text-ink">다음 행사가 열리면 가장 먼저 알려드릴게요.</p>
                <AlertSignup id="alert-email-more" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6 rounded-2xl bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)] md:flex-row md:items-center md:justify-between md:p-10">
              <div>
                <p className="mb-2 text-sm font-bold text-teal-deep">다음 행사</p>
                <h2 className="font-heading text-section leading-tight font-extrabold tracking-[-0.03em] break-keep text-ink">
                  다음 만남을 기다려 주세요
                </h2>
                <p className="mt-2 text-base text-ink-soft">다음 행사가 열리면 가장 먼저 알려드릴게요.</p>
              </div>
              <AlertSignup id="alert-email" />
            </div>
          )}
        </div>
      </section>

      {/* ── 분류별 하이라이트 ──────────────────────────────────── */}
      {highlights.length > 0 && (
        <section className={`${SECTION} border-b border-line bg-white py-16 md:py-24`}>
          <div className={INNER}>
            <h2 className="font-heading text-section leading-tight font-extrabold tracking-[-0.03em] break-keep text-ink">강원에서 이어온 만남</h2>
            <p className="mt-3 text-base break-keep text-ink-soft">원주·강릉·고성·삼척·인제, 가평·청주에서도 함께했어요.</p>
            <ul className="mt-8 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
              {highlights.map((it) => (
                <li key={it.key}>
                  <Link href={it.href} className="group relative block aspect-[4/5] overflow-hidden rounded-xl bg-line">
                    <Cover item={it} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 md:p-5">
                      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-ink">{it.category}</span>
                      <p className="mt-2 font-heading text-[clamp(15px,1.5vw,20px)] leading-snug font-extrabold break-keep text-white">{it.title}</p>
                      <p className="mt-1 text-xs text-white/85">{it.year} · {it.region}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── 전체 기록 ───────────────────────────────────────────── */}
      <section id="archive" className={`${SECTION} scroll-mt-16 border-b border-line bg-surface py-16 md:py-24`}>
        <div className={INNER}>
          <div className="flex items-baseline gap-3">
            <h2 className="font-heading text-section leading-tight font-extrabold tracking-[-0.03em] text-ink">해마다 쌓인 기록</h2>
            <span className="text-sm text-muted tabular-nums">{shown.length}건</span>
          </div>

          <div className="z-10 -mx-5 mt-6 md:sticky md:top-16 space-y-2 border-y border-line bg-surface/95 px-5 py-3 backdrop-blur md:-mx-10 md:px-10 lg:-mx-15 lg:px-15">
            <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="분류">
              {(['all', ...CATEGORIES] as const).map((c) => (
                <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={filterBtn(cat === c)}>
                  {c === 'all' ? '전체' : c}
                </button>
              ))}
            </div>
            <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="연도">
              {(['all', ...years] as const).map((y) => (
                <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} className={filterBtn(year === y)}>
                  {y === 'all' ? '모든 연도' : y}
                </button>
              ))}
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="py-16 text-center text-base text-muted">조건에 맞는 행사가 없어요. 다른 분류를 선택해 보세요.</p>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-5 md:gap-y-8 lg:grid-cols-4">
              {shown.map((it) => (
                <li key={it.key}>
                  <Link href={it.href} className="group block">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-line">
                      <Cover item={it} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CAT_STYLE[it.category]}`}>{it.category}</span>
                      <span className="text-xs text-muted tabular-nums">{it.year} · {it.region}</span>
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 text-[15px] leading-snug font-bold break-keep text-ink group-hover:text-teal-deep md:text-base">
                      {it.title}
                    </h3>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
