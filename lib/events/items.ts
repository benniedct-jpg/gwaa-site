import type { ArchiveEvent, EventCard } from '@/types';
import { buildPastItems } from '@/lib/pastEvents';
import { EVENT_META, displayTitle, guessCategory, guessRegion, type EventCategory } from '@/lib/events/meta';

// 목록·상세 공통 '지난 행사' 표시 항목 (분류·정렬일·지역·대표 사진 적용, 최신순)
export type EventItem = {
  key: string; href: string; title: string; year: number; sort: string; order: number;
  region: string; category: EventCategory; cover?: string; poster?: string | null;
};

export function buildEventItems(events: EventCard[], archives: ArchiveEvent[]): EventItem[] {
  return buildPastItems(events, archives)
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
    .sort((a, b) => (b.sort !== a.sort ? (b.sort > a.sort ? 1 : -1) : a.order - b.order));
}

/** 상세 머리용: 분류·연도·지역 (메타가 없으면 제목·장소로 추정) */
export function detailMeta(key: string, title: string, loc?: string, fallbackYear?: number) {
  const m = EVENT_META[key];
  return {
    category: m?.category ?? guessCategory(title),
    year: m ? Number(m.sort.slice(0, 4)) : fallbackYear,
    region: m?.region ?? guessRegion(loc),
  };
}
