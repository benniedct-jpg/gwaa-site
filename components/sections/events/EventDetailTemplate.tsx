'use client';

import { Bell, ChevronDown, Flag, Flower2, Footprints, GraduationCap, Leaf, Medal, Shield, Tent, TrainFront } from 'lucide-react';
import type { EventConcept, ConceptIcon } from '@/lib/events/concepts';
import FlowingGallery from '@/components/ui/FlowingGallery';
import { optimizedSrc } from '@/lib/utils';
import { detailMeta } from '@/lib/events/items';
import type { RecordVideo } from '@/lib/events/records';
import { DetailBack, DetailFooter, DetailTags, OfficialPoster } from './EventBits';

// 끝난 행사 상세 공통 틀 — /events/N(끝난 행사)과 /events/archive/N이 같은 순서로 보인다.
// 머리 → 소개(문단·프로그램 칩·행사 정보 | 공식 포스터) → 현장 기록(사진·영상) → 당시 행사 안내(접힘) → 후원 → 꼬리
// 구성·문구: 코덱스 회의(작업기록/codex-행사소개-회의.md, codex-행사소개-3차.md)

export type EventDetailTemplateProps = {
  selfKey: string;
  title: string;
  loc?: string;
  year?: number;
  subtitle?: string;
  date?: string;
  place?: string;
  organizer?: string;
  part?: string;
  desc?: string;
  heroImg?: string;
  posters: string[];
  photos: string[];
  videos?: RecordVideo[];
  /** 프로그램 칩(lib/events/program-chips.json) */
  programs?: string[];
  credit?: string;
  info?: React.ReactNode;
  /** 후원·협력 로고 — 접힌 안내와 별개로 항상 보인다 */
  sponsors?: React.ReactNode;
  /** 행사 콘셉트(색·말·소품) — lib/events/concepts.ts */
  concept?: EventConcept;
};

const ICONS: Record<ConceptIcon, typeof Leaf> = {
  campus: GraduationCap, train: TrainFront, camp: Tent, medal: Medal, leaf: Leaf,
  bell: Bell, flag: Flag, flower: Flower2, shield: Shield, walk: Footprints,
};

const SECTION = 'px-5 md:px-10 lg:px-15';
const INNER = 'mx-auto w-full max-w-[1100px]';
const H2 = 'font-heading text-[clamp(22px,2.6vw,32px)] leading-tight font-extrabold tracking-[-0.03em] break-keep text-ink';

export default function EventDetailTemplate(p: EventDetailTemplateProps) {
  const meta = detailMeta(p.selfKey, p.title, p.loc, p.year);
  const hero = p.heroImg || p.photos[0] || p.posters[0];
  const heroIsPoster = !!hero && p.posters.includes(hero);
  const sidePosters = p.posters.filter((x) => x !== hero);
  const videos = p.videos ?? [];
  const programs = p.programs ?? [];
  const c = p.concept;
  const Icon = c ? ICONS[c.icon] : null;
  // 콘셉트 색: 없으면 협회 기본(청록)
  const themeVars = {
    '--c-ink': c?.ink ?? 'var(--color-teal-deep)',
    '--c-tint': c?.accent ? `color-mix(in srgb, ${c.accent} 16%, white)` : 'var(--color-teal-tint)',
    '--c-accent': c?.accent ?? 'var(--color-teal)',
  } as React.CSSProperties;
  const facts = [
    { k: '일시', v: p.date },
    { k: '장소', v: p.place },
    { k: '주최·주관', v: p.organizer },
    { k: '구분', v: p.part },
  ].filter((f) => f.v);

  const pauseOthers = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    document.querySelectorAll<HTMLVideoElement>('[data-record-video]').forEach((el) => {
      if (el !== e.currentTarget) el.pause();
    });
  };

  return (
    <div className="bg-white" style={themeVars}>
      {/* ── 머리 ── */}
      <div className="relative h-[70vh] min-h-[420px] overflow-hidden bg-ink md:h-[64vh]">
        {hero && heroIsPoster && (
          <div aria-hidden className="absolute inset-0 scale-110 bg-cover bg-center blur-[26px]" style={{ backgroundImage: `url(${optimizedSrc(hero, 64)})` }} />
        )}
        {hero && (
          <img
            src={optimizedSrc(hero, 1200)}
            alt=""
            fetchPriority="high"
            className={`absolute inset-0 size-full ${heroIsPoster ? 'object-contain' : 'object-cover'}`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent from-30% to-black/80" />
        <div className="absolute top-5 left-4 z-[2] md:left-10">
          <DetailBack />
        </div>
        <div className="absolute inset-x-0 bottom-0 z-[2] px-5 pb-8 md:px-15">
          <DetailTags {...meta} />
          <h1 className="mt-3 max-w-[900px] font-heading text-[clamp(30px,5vw,56px)] leading-[1.1] font-black tracking-[-0.03em] break-keep text-white">
            {p.title}
          </h1>
          {c?.tagline && (
            <p className="mt-3 flex items-center gap-2 text-[clamp(16px,1.8vw,20px)] font-bold break-keep text-white">
              {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
              {c.tagline}
            </p>
          )}
          {p.subtitle && <p className="mt-2 max-w-[700px] text-base leading-relaxed text-white/80">{p.subtitle}</p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/90">
            {p.date && <span>{p.date}</span>}
            {p.place && <span>{p.place}</span>}
          </div>
        </div>
      </div>

      {/* ── 소개: 문단 → 프로그램 → 행사 정보 | 공식 포스터 (모바일은 정보 다음에 포스터) ── */}
      <section className={`${SECTION} py-12 md:py-16`}>
        <div className={`${INNER} grid gap-10 md:grid-cols-[1fr_300px] md:items-start md:gap-14`}>
          <div>
            <h2 className={H2}>행사 소개</h2>
            <span aria-hidden className="mt-3 block h-1 w-10 rounded-full bg-[var(--c-accent)]" />
            {p.desc && <p className="mt-5 max-w-[640px] text-[16px] leading-[1.9] break-keep whitespace-pre-line text-ink-soft md:text-[17px]">{p.desc}</p>}
            {programs.length > 0 && (
              <div className="mt-7">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--c-ink)]">
                  {Icon && <Icon className="size-4" aria-hidden />}
                  {c?.label ?? '프로그램'}
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {programs.map((x) => (
                    <li key={x} className="rounded-full bg-[var(--c-tint)] px-3.5 py-1.5 text-sm font-semibold break-keep text-[var(--c-ink)]">{x}</li>
                  ))}
                </ul>
              </div>
            )}
            {facts.length > 0 && (
              <dl className="mt-8 max-w-[640px] divide-y divide-line border-y border-line">
                {facts.map((f) => (
                  <div key={f.k} className="grid grid-cols-[72px_1fr] gap-3 py-3 text-sm">
                    <dt className="font-bold text-muted">{f.k}</dt>
                    <dd className="break-keep text-ink-soft">{f.v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {p.credit && <p className="mt-4 text-sm text-muted">{p.credit}</p>}
          </div>
          {sidePosters.length > 0 && <OfficialPoster posters={sidePosters} title={p.title} />}
        </div>
      </section>

      {/* ── 현장 기록 ── */}
      {(p.photos.length > 0 || videos.length > 0) && (
        <section className={`${SECTION} border-t border-line bg-surface py-12 md:py-16`}>
          <div className={INNER}>
            <div className="flex items-baseline gap-3">
              <h2 className={H2}>현장 기록</h2>
              <span className="text-sm text-muted tabular-nums">
                {[p.photos.length && `사진 ${p.photos.length}`, videos.length && `영상 ${videos.length}`].filter(Boolean).join(' · ')}
              </span>
            </div>
          </div>
          {p.photos.length >= 3 ? (
            <div className="mt-6">
              <FlowingGallery images={p.photos} seed={p.selfKey.length * 997 + p.photos.length} max={72} />
            </div>
          ) : p.photos.length > 0 ? (
            <div className={`${INNER} mt-6 grid grid-cols-2 gap-3`}>
              {p.photos.map((src) => (
                <img key={src} src={optimizedSrc(src, 828)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
              ))}
            </div>
          ) : null}
          {videos.length > 0 && (
            <div className={`${INNER} mt-8`}>
              <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0 [scrollbar-width:thin]">
                {videos.map((v) => (
                  <li key={v.src} className="w-[44vw] max-w-[220px] shrink-0 snap-start">
                    <video
                      data-record-video
                      src={v.src}
                      poster={v.poster}
                      controls
                      playsInline
                      preload="none"
                      onPlay={pauseOthers}
                      className="aspect-[9/16] w-full rounded-lg bg-black object-cover"
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── 당시 행사 안내(접힘) ── */}
      {p.info && (
        <section className={`${SECTION} border-t border-line py-10 md:py-12`}>
          <div className={INNER}>
            <details className="group rounded-xl border border-line">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 text-base font-bold text-ink [&::-webkit-details-marker]:hidden">
                당시 행사 안내 보기
                <ChevronDown className="size-5 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
              </summary>
              <div className="border-t border-line px-1 py-6 md:px-5">{p.info}</div>
            </details>
          </div>
        </section>
      )}

      {p.sponsors}

      <DetailFooter selfKey={p.selfKey} category={meta.category} />
    </div>
  );
}
