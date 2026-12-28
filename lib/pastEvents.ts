import type { ArchiveEvent, EventCard } from '@/types';
import { effectiveStatus } from '@/lib/eventStatus';

// "지난 행사" 병합의 단일 소스 — /events 공개 목록과 관리자 아카이브 탭이 같은 로직을 쓴다.
// 종료된 상세행사(event_cards, ended)는 /events/[id]로, 아카이브는 /events/archive/[id]로 링크.

// '2026. 5. 30.'처럼 한 자리 월·일도 두 자리로 맞춘다(안 맞추면 5월이 11월보다 최신으로 정렬됨)
export const dateKey8 = (s?: string, y?: number) => {
  const m = (s || '').match(/(20\d{2})[.\-/]\s*(\d{1,2})(?:[.\-/]\s*(\d{1,2})(?!\d))?/);
  if (m) return `${m[1]}${m[2].padStart(2, '0')}${(m[3] ?? '').padStart(2, '0')}`;
  return (s || String(y ?? '')).replace(/[^0-9]/g, '').slice(0, 4).padEnd(8, '0');
};

export const yearOf = (s?: string, fallback?: number) => {
  const m = (s || '').match(/\d{4}/);
  return m ? Number(m[0]) : (fallback ?? new Date().getFullYear());
};

// 정렬키/연도: 정확한 종료일(end_date)·시작일 우선 → date_text 폴백
export const eventKey8 = (e: EventCard) => {
  const d = e.endDate || e.startDate;
  return d ? d.replace(/[^0-9]/g, '').slice(0, 8).padEnd(8, '0') : dateKey8(e.date);
};

export const eventYear = (e: EventCard) => {
  const d = e.endDate || e.startDate;
  return d ? Number(d.slice(0, 4)) : yearOf(e.date);
};

export type PastItem = {
  key: string; href: string; title: string; loc?: string; year: number;
  date?: string; thumb?: string | null; ppl?: string | number; feat?: boolean;
  sortKey: string; order: number;
  kind: 'event' | 'archive';
  event?: EventCard; archive?: ArchiveEvent;
};

// 최신순 정렬. 날짜가 같으면(연도만 있는 항목 등) order 오름차순 — 관리자 ↑↓가 실제 노출 순서를 바꾼다.
export function buildPastItems(events: EventCard[], archives: ArchiveEvent[]): PastItem[] {
  const ended: PastItem[] = events
    .filter((e) => effectiveStatus(e) === 'ended')
    .map((e) => ({
      key: `ev-${e.id ?? e.order}`,
      href: `/events/${e.id ?? e.order}`,
      title: e.title,
      loc: e.loc,
      year: eventYear(e),
      date: e.date,
      thumb: e.imageData || (e.images && e.images[0]) || null,
      feat: false,
      sortKey: eventKey8(e),
      order: e.order ?? 0,
      kind: 'event' as const,
      event: e,
    }));

  const arcs: PastItem[] = [...archives].map((a) => ({
    key: `arc-${a.id ?? a.order}`,
    href: `/events/archive/${a.id ?? a.order}`,
    title: a.title,
    loc: a.loc,
    year: a.year,
    date: a.date,
    thumb: a.imageData || (a.images && a.images[0]) || null,
    ppl: a.ppl,
    feat: a.feat,
    sortKey: dateKey8(a.date, a.year),
    order: a.order ?? 0,
    kind: 'archive' as const,
    archive: a,
  }));

  return [...ended, ...arcs].sort((a, b) => {
    if (b.sortKey !== a.sortKey) return b.sortKey > a.sortKey ? 1 : -1;
    return a.order - b.order;
  });
}
