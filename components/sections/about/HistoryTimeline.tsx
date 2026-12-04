import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ChevronDown, Flag } from 'lucide-react';
import { CONTINUING, HISTORY, ORIGIN, SERIES, type HistoryKind } from '@/lib/history';

// 협회 연혁 (2026-12-04 합의안, 수현 OK)
// 첫머리 → 이어 온 시리즈 3개(같은 크기 칸: 줄 길이로 규모를 비교하지 않게) → 2년째 이어지는 행사(작게)
// → 시작점 2021 → 연도별 전체 기록(접힘). 문구: 코덱스 3차(작업기록/codex-연혁기획-3차_제목.md).
const KIND_STYLE: Record<HistoryKind, string> = {
  축제: 'bg-teal-tint text-teal-deep',
  교육: 'bg-surface text-ink-soft',
  공익: 'bg-orange-tint text-orange-hover',
  협약: 'bg-ink text-white',
};

function MaybeLink({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return <span>{children}</span>;
  return (
    <Link href={href} className="underline decoration-line underline-offset-4 transition-colors hover:text-teal-deep hover:decoration-teal">
      {children}
    </Link>
  );
}

export default function HistoryTimeline() {
  return (
    <section id="history" className="scroll-mt-20 border-b border-line bg-white px-5 py-16 md:px-10 md:py-24 lg:px-15">
      <div className="mx-auto w-full max-w-[1040px]">
        {/* 1. 첫머리 */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="mb-2 text-sm font-bold text-teal-deep">협회 연혁</p>
            <h2 className="font-heading text-section leading-tight font-extrabold tracking-[-0.03em] text-balance text-ink">
              해마다 이어 온 행사
            </h2>
            <p className="mt-3 text-body leading-relaxed text-pretty text-ink-soft">
              2021년부터 반려동물 문화행사와 산책교육을 해마다 이어 왔습니다.
            </p>
          </div>
          <p className="shrink-0 md:text-right">
            <span className="block text-sm text-muted">누적 참가자</span>
            <span className="font-heading text-4xl font-black tracking-[-0.03em] text-teal-deep tabular-nums">4만 명+</span>
          </p>
        </div>

        {/* 2. 이어 온 시리즈 — 같은 크기 칸 */}
        <ul className="mt-10 grid gap-3 md:grid-cols-3">
          {SERIES.map((s) => (
            <li key={s.name} className="flex flex-col rounded-xl border border-line bg-surface p-5 md:p-6">
              <p className="text-sm font-bold text-teal-deep">{s.place}</p>
              <h3 className="mt-1 text-card font-extrabold leading-snug break-keep text-ink">
                {s.name}
                {s.brand && <span className="whitespace-nowrap"> {s.brand}</span>}
              </h3>
              {s.note && <p className="mt-1 text-sm text-muted">{s.note}</p>}
              <ol className="mt-5 divide-y divide-line border-t border-line">
                {s.years.map((y) => (
                  <li key={y.year} className="flex items-baseline gap-4 py-2.5">
                    <span className="w-12 shrink-0 font-heading text-lg font-black text-ink tabular-nums">{y.year}</span>
                    <span className="flex flex-wrap gap-x-3 gap-y-1 text-body break-keep text-ink-soft">
                      {y.items.map((it) => (
                        <MaybeLink key={it.label} href={it.href}>
                          {it.label}
                        </MaybeLink>
                      ))}
                    </span>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>

        {/* 3. 2년째 이어지는 행사 (작게) */}
        <div className="mt-8">
          <h3 className="text-sm font-bold text-ink">2년째 이어지는 행사</h3>
          <ul className="mt-3 grid gap-2 md:grid-cols-3">
            {CONTINUING.map((c) => {
              const sameLabel = c.steps.every((x) => x.label === c.steps[0].label);
              return (
                <li key={c.name} className="rounded-lg border border-line px-4 py-3">
                  <p className="text-sm break-keep text-muted">
                    <span className="font-bold text-ink">
                      {c.place} {c.name}
                    </span>
                    {c.with ? ` · ${c.with}` : ''}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm break-keep text-ink-soft">
                    {c.steps.map((st, i) => (
                      <span key={st.year} className="inline-flex items-center gap-2">
                        {i > 0 && <ArrowRight className="size-3.5 text-muted" aria-hidden />}
                        <MaybeLink href={st.href}>
                          <span className="font-bold tabular-nums">{st.year}</span>
                          {sameLabel ? '' : ` ${st.label}`}
                        </MaybeLink>
                      </span>
                    ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 4. 시작점 */}
        <Link
          href={ORIGIN.href}
          className="mt-8 flex items-center gap-4 rounded-xl bg-teal-tint px-5 py-4 transition-opacity duration-200 hover:opacity-85"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-teal-deep">
            <Flag className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-teal-deep">시작점 · {ORIGIN.year}</span>
            <span className="block text-body font-bold break-keep text-ink">
              {ORIGIN.title} <span className="font-normal text-ink-soft">— {ORIGIN.text}</span>
            </span>
          </span>
        </Link>

        {/* 5. 연도별 전체 기록 (접힘) */}
        <h3 className="mt-14 text-card font-extrabold text-ink">연도별 전체 기록</h3>
        <p className="mt-1 text-sm text-muted">행사·교육·공익 활동·협약을 해마다 모았어요.</p>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {HISTORY.map((g) => (
            <details key={g.year} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex items-baseline gap-3">
                  <span className="font-heading text-2xl font-black text-ink tabular-nums">{g.year}</span>
                  <span className="text-sm text-muted">{g.items.length}건</span>
                </span>
                <ChevronDown
                  className="size-5 text-muted transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                  aria-hidden
                />
              </summary>
              <ul className="pb-5">
                {g.items.map((it) => (
                  <li
                    key={it.date + it.title}
                    className="grid gap-1 py-3 sm:grid-cols-[104px_1fr_auto] sm:items-center sm:gap-x-4 sm:py-2.5"
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-sm text-muted tabular-nums">{it.date}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold sm:hidden ${KIND_STYLE[it.kind]}`}>{it.kind}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-body font-bold break-keep text-ink">{it.title}</span>
                      <span className="block text-sm text-muted">
                        {it.host ? `${it.host} · ` : ''}
                        {it.place}
                      </span>
                    </span>
                    <span className={`hidden w-fit rounded-full px-2.5 py-0.5 text-xs font-bold sm:inline ${KIND_STYLE[it.kind]}`}>
                      {it.kind}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
