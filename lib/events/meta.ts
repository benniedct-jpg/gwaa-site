// /events 목록 표시용 메타 — DB 스키마를 바꾸지 않고 코드에서 관리한다.
// 키: 'ev-<event_cards.id>' | 'arc-<archive_events.id>' (lib/pastEvents의 PastItem.key와 같음)
// - sort: 정렬용 날짜(YYYYMMDD). 날짜가 '2025년'처럼 뭉뚱그려진 항목도 최신순이 흔들리지 않게.
// - cover: 목록 카드 대표 사진(그 행사의 운영 사이트 사진 중 현장 컷). 없으면 포스터를 액자형으로.
// - title: 카드 표기용(공식 행사명은 상세에서 그대로). 없으면 앞 연도만 떼고 원래 제목.
// 새 행사를 관리자에서 추가하면 메타가 없어도 기본값(DB 날짜·지역·첫 이미지)으로 정상 표시된다.

export type EventCategory = '축제' | '교육' | '여름 시즌' | '공익';
export const CATEGORIES: EventCategory[] = ['축제', '교육', '여름 시즌', '공익'];

export type EventMeta = {
  category: EventCategory;
  sort: string;
  region: string;
  cover?: string;
  title?: string;
  /** 공식 포스터·안내 이미지 — 상세 '공식 포스터' 칸에 모으고 사진 갤러리에서는 뺀다 */
  posters?: string[];
};

const I = '/images/events';

export const EVENT_META: Record<string, EventMeta> = {
  // ── event_cards (상세 행사) ──
  'ev-1': { category: '여름 시즌', sort: '20260710', region: '고성', cover: `${I}/beach-gosung-2025/02.webp`, title: '고성 썬베드비치', posters: ['https://hanvzguytjjmrwbhfoei.supabase.co/storage/v1/object/public/gwaa-images/1783683195837-is9dqp.jpeg'] },
  'ev-2': { category: '축제', sort: '20260718', region: '고성', cover: `${I}/gosung-2026/recap/vid2.jpg`, title: '고성 미션트레킹 & 힐링 비치', posters: [`${I}/gosung-2026/01.webp`] },
  'ev-3': { category: '축제', sort: '20260904', region: '고성', cover: `${I}/jamboree-2026/recap/p10.webp`, title: 'Camping with Petscout', posters: [`${I}/jamboree-2026/poster.webp`] },
  'ev-4': { category: '축제', sort: '20260913', region: '강릉', cover: `${I}/olimpet-2026/recap/p16.webp`, posters: [`${I}/olimpet-2026/poster.webp`] },
  'ev-7': { category: '교육', sort: '20261004', region: '원주' },
  'ev-5': { category: '축제', sort: '20261017', region: '원주', cover: `${I}/wonju-2026/recap/photo-11.webp`, posters: [`${I}/wonju-2026/poster.webp`] },
  'ev-8': { category: '교육', sort: '20261114', region: '가평' },
  // ── archive_events (지난 행사 기록) ──
  'arc-16': { category: '축제', sort: '20260530', region: '청주', cover: `${I}/chungju-2025/08.webp`, posters: [`${I}/chungju-2025/35.webp`, `${I}/chungju-2025/36.webp`] },
  'arc-25': { category: '공익', sort: '20260716', region: '고성', cover: `${I}/gosung-shelter-2026/01.webp`, title: '유기동물지원센터 물품 기부' },
  'arc-17': { category: '교육', sort: '20260614', region: '원주', cover: `${I}/walk-edu-2026/01.webp`, posters: [`${I}/walk-edu-2026/26.webp`] },
  'arc-2': { category: '축제', sort: '20251018', region: '고성', cover: `${I}/gosung-trek-2025/01.webp`, title: '미션 도그 트레킹 2025', posters: [`${I}/gosung-trek-2025/31.webp`, `${I}/gosung-trek-2025/32.webp`] },
  'arc-14': { category: '공익', sort: '20251001', region: '가평', cover: `${I}/gapyeong-adopt-2025/01.webp`, title: '유기동물 사회화 교육' },
  'arc-1': { category: '축제', sort: '20251004', region: '원주', cover: `${I}/wonju-2025/09.webp`, posters: [`${I}/wonju-2025/29.webp`, `${I}/wonju-2025/21.webp`] },
  'arc-24': { category: '축제', sort: '20250928', region: '강릉', posters: ['https://hanvzguytjjmrwbhfoei.supabase.co/storage/v1/object/public/gwaa-images/olimpet-2025-poster.jpg'] },
  'arc-3': { category: '여름 시즌', sort: '20250809', region: '고성', cover: `${I}/beach-gosung-2025/09.webp`, title: '고성 해변요가' },
  'arc-18': { category: '여름 시즌', sort: '20250701', region: '고성', cover: `${I}/sunbed-gosung-2025/03.webp`, title: '고성 썬베드비치', posters: [`${I}/sunbed-gosung-2025/20.webp`, `${I}/sunbed-gosung-2025/21.webp`] },
  'arc-5': { category: '축제', sort: '20250607', region: '가평', cover: `${I}/gapyeong-2025/09.webp`, posters: [`${I}/gapyeong-2025/33.webp`, `${I}/gapyeong-2025/27.webp`, `${I}/gapyeong-2025/29.webp`, `${I}/gapyeong-2025/25.webp`, `${I}/gapyeong-2025/32.webp`, `${I}/gapyeong-2025/31.webp`, `${I}/gapyeong-2025/80.webp`, `${I}/gapyeong-2025/22.webp`, `${I}/gapyeong-2025/21.webp`, `${I}/gapyeong-2025/20.webp`] },
  'arc-6': { category: '교육', sort: '20250517', region: '원주', cover: `${I}/walk-edu-2025/03.webp`, posters: [`${I}/walk-edu-2025/01.webp`, `${I}/walk-edu-2025/02.webp`] },
  'arc-4': { category: '공익', sort: '20250401', region: '원주', cover: `${I}/dangdang-2025/09.webp`, posters: [`${I}/dangdang-2025/05.webp`, `${I}/dangdang-2025/08.webp`] },
  'arc-15': { category: '축제', sort: '20241130', region: '원주', cover: `${I}/dangdang-crew/03.webp`, posters: [`${I}/dangdang-crew/50.webp`, `${I}/dangdang-crew/02.webp`] },
  'arc-8': { category: '축제', sort: '20241019', region: '강릉', cover: `${I}/olimpet-2024/09.webp`, posters: [`${I}/olimpet-2024/01.webp`, `${I}/olimpet-2024/19.webp`, `${I}/olimpet-2024/20.webp`] },
  'arc-7': { category: '축제', sort: '20241019', region: '원주', cover: `${I}/wonju-2024/31.webp` },
  'arc-9': { category: '축제', sort: '20240928', region: '삼척', cover: `${I}/samcheok-trek-2024/01.webp`, posters: [`${I}/samcheok-trek-2024/06.webp`, `${I}/samcheok-trek-2024/02.webp`, `${I}/samcheok-trek-2024/05.webp`, `${I}/samcheok-trek-2024/04.webp`] },
  'arc-12': { category: '공익', sort: '20240601', region: '강원', cover: `${I}/dangdang-plogging-2024/02.webp` },
  'arc-10': { category: '공익', sort: '20240518', region: '원주', cover: `${I}/playground-2024/01.webp` },
  'arc-11': { category: '교육', sort: '20240501', region: '원주', cover: `${I}/edu-2024/01.webp` },
  'arc-13': { category: '축제', sort: '20231021', region: '강릉', cover: `${I}/gangwon-fest-2023/01.webp`, posters: [`${I}/gangwon-fest-2023/64.webp`, `${I}/gangwon-fest-2023/65.webp`] },
  'arc-20': { category: '축제', sort: '20221122', region: '원주·온라인', cover: `${I}/photo-contest-2022/04.webp`, posters: [`${I}/photo-contest-2022/05.webp`, `${I}/photo-contest-2022/01.webp`, `${I}/photo-contest-2022/02.webp`, `${I}/photo-contest-2022/09.webp`, `${I}/photo-contest-2022/10.webp`, `${I}/photo-contest-2022/11.webp`, `${I}/photo-contest-2022/14.webp`, `${I}/photo-contest-2022/15.webp`, `${I}/photo-contest-2022/16.webp`, `${I}/photo-contest-2022/17.webp`, `${I}/photo-contest-2022/03.webp`] },
  'arc-19': { category: '공익', sort: '20220301', region: '강릉', cover: `${I}/gangreung-relief-2022/01.webp`, title: '강릉시와 업무협약 (재난 대비 안전키트)' },
  'arc-22': { category: '교육', sort: '20220201', region: '원주', cover: `${I}/cooking-class-2022/02.webp` },
  'arc-21': { category: '축제', sort: '20211101', region: '원주', cover: `${I}/gangwon-fest-2021/02.webp`, posters: [`${I}/gangwon-fest-2021/04.webp`, `${I}/gangwon-fest-2021/01.webp`] },
};

// 분류별 하이라이트 1장씩 — 현장 사진이 있는 대표 행사
export const HIGHLIGHT_KEYS: Record<EventCategory, string> = {
  축제: 'arc-5',
  교육: 'arc-17',
  '여름 시즌': 'arc-3',
  공익: 'arc-14',
};

// 이벤트 목록 첫 화면 사진(인파 컷)
export const EVENTS_HERO_PHOTO = `${I}/gapyeong-2025/12.webp`;

const KEYWORD_CATEGORY: [RegExp, EventCategory][] = [
  [/해변|비치|요가/, '여름 시즌'],
  [/교육|크루|클래스|특강/, '교육'],
  [/봉사|플로깅|유기|방범|협약|운동장/, '공익'],
];

export function guessCategory(title: string): EventCategory {
  return KEYWORD_CATEGORY.find(([re]) => re.test(title))?.[1] ?? '축제';
}

const REGIONS = ['원주', '강릉', '고성', '삼척', '인제', '춘천', '속초', '평창', '가평', '청주'];
export function guessRegion(loc?: string): string {
  const s = loc || '';
  return REGIONS.find((r) => s.includes(r)) ?? (s.split('·').pop()?.trim() || '');
}

export const displayTitle = (title: string) => title.replace(/^20\d{2}\s+/, '');
