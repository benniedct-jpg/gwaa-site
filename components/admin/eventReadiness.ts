import type { EventCard } from '@/types';

// 행사 준비 체크리스트 — 사이트 공개·자동 안내(접수·확정·전날 알림톡)에 필요한 칸.
// 행사 만들기 창·행사 카드·오늘 화면이 같은 기준을 쓴다.
export type ReadyItem = { key: string; label: string; ok: boolean; why: string };

export function eventReadiness(ev: Partial<EventCard>): { items: ReadyItem[]; done: number; total: number; warn: string | null } {
  const t = (v?: string | null) => !!v && !!String(v).trim();
  const items: ReadyItem[] = [
    { key: 'img', label: '대표 이미지', ok: t(ev.imageData), why: '행사 카드·상세에 보여요' },
    { key: 'title', label: '행사명', ok: t(ev.title), why: '모든 안내에 들어가요' },
    { key: 'date', label: '날짜 표기', ok: t(ev.date), why: '카드·알림톡에 그대로 나가요' },
    { key: 'range', label: '시작·종료일', ok: t(ev.startDate) && t(ev.endDate), why: 'D-day·전날 안내·자동 종료에 써요' },
    { key: 'loc', label: '장소', ok: t(ev.loc), why: '알림톡·상세에 들어가요' },
    { key: 'prep', label: '준비물', ok: t(ev.prepItems), why: '전날 안내에 들어가요(없으면 "없음")' },
    { key: 'link', label: '신청 링크', ok: t(ev.link), why: '모집 시작 문자·신청 버튼에 써요' },
  ];
  const warn = ev.startDate && ev.endDate && ev.endDate < ev.startDate ? '종료일이 시작일보다 빨라요' : null;
  return { items, done: items.filter((i) => i.ok).length, total: items.length, warn };
}
