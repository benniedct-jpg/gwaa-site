import { ChevronDown } from 'lucide-react';
import { HISTORY, MILESTONES, type HistoryKind } from '@/lib/history';

// 협회 연혁(2026-12 개편): 이정표 4개 + 연도별 접기 목록(최근 2년 펼침), 한 줄 기록.
const KIND_STYLE: Record<HistoryKind, string> = {
  축제: 'bg-teal-tint text-teal-deep',
  교육: 'bg-surface text-ink-soft',
  공익: 'bg-orange-tint text-orange-hover',
  협약: 'bg-ink text-white',
};

export default function HistoryTimeline() {
  return (
    <section id="history" className="scroll-mt-20 border-b border-line bg-white px-5 py-16 md:px-10 md:py-24 lg:px-15">
      <div className="mx-auto w-full max-w-[860px]">
        <p className="mb-2 text-sm font-bold text-teal-deep">협회 연혁</p>
        <h2 className="font-heading text-section leading-tight font-extrabold tracking-[-0.03em] text-balance text-ink">
          2021년부터 걸어온 기록
        </h2>
        <p className="mt-3 text-base text-ink-soft">누적 참가자 4만명+</p>

        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MILESTONES.map((m) => (
            <li key={m.year} className="rounded-xl border border-line bg-surface p-5">
              <p className="font-heading text-2xl font-black text-teal-deep">{m.year}</p>
              <p className="mt-2 text-sm leading-relaxed break-keep text-ink">{m.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 divide-y divide-line border-y border-line">
          {HISTORY.map((g, i) => (
            <details key={g.year} open={i < 2} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex items-baseline gap-3">
                  <span className="font-heading text-2xl font-black text-ink">{g.year}</span>
                  <span className="text-sm text-muted">{g.items.length}건</span>
                </span>
                <ChevronDown className="size-5 text-muted transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
              </summary>
              <ul className="pb-5">
                {g.items.map((it) => (
                  <li
                    key={it.date + it.title}
                    className="grid gap-1 py-3 sm:grid-cols-[104px_1fr_auto] sm:items-center sm:gap-x-4 sm:py-2.5"
                  >
                    {/* 모바일: 날짜·구분을 한 줄 위에 → 제목에 폭을 다 쓴다 */}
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
