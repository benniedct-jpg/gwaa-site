// 끝난 행사 '그날의 기록' — 행사 후기 사진·영상 (운영 사이트에 올라간 것 그대로, 중복 제외)
// 키: 'ev-<event_cards.id>'. 지난 행사 기록(archive)은 DB images를 그대로 쓴다.
// 새 후기는 scripts/add-event-media.mjs 가 lib/events/recap-media.json 에 자동 기록 → RECAP_SLUG 로 행사와 연결.

import recapMedia from './recap-media.json';
import introCopy from './intro-copy.json';
import programChips from './program-chips.json';

export type RecordVideo = { src: string; poster?: string };
export type EventRecord = { photos?: string[]; videos?: RecordVideo[]; summary?: string[]; organizer?: string };

const E = '/images/events';
const MEDIA = process.env.NEXT_PUBLIC_MEDIA_BASE || '/images';
const pad = (n: number) => String(n).padStart(2, '0');
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

const PETSCOUT_PHOTOS = [
  'p05', 'p03', 'p04', 'p06', 'p20', 'p25', 'p37', 'p42', 'p45', 'p50', 'p53', 'p01', 'p02', 'p13', 'p24', 'p33', 'p35',
  'p43', 'p47', 'p48', 'p54', 'p12', 'p10', 'p26', 'p27', 'p28', 'p32', 'p44', 'p46', 'p51', 'p52', 'p07', 'p18', 'p21',
  'p15', 'p16', 'p17', 'p11', 'p19', 'p14', 'p22', 'p30', 'p34', 'p38', 'p39', 'p40', 'p41', 'p49',
];

export const EVENT_RECORDS: Record<string, EventRecord> = {
  'ev-2': {
    videos: range(3).map((n) => ({ src: `${E}/gosung-2026/recap/vid${n}.mp4`, poster: `${E}/gosung-2026/recap/vid${n}.jpg` })),
  },
  'ev-3': {
    photos: PETSCOUT_PHOTOS.map((p) => `${E}/jamboree-2026/recap/${p}.webp`),
    videos: [
      ...range(7).map((n) => ({ src: `${E}/jamboree-2026/recap/clip${n}.mp4`, poster: `${E}/jamboree-2026/recap/clip${n}.jpg` })),
      ...range(10).map((n) => ({ src: `${E}/jamboree-2026/reels/reel${n}.mp4`, poster: `${E}/jamboree-2026/reels/reel${n}.jpg` })),
    ],
  },
  'ev-4': {
    photos: range(44).map((n) => `${E}/olimpet-2026/recap/p${pad(n)}.webp`),
    videos: range(7).map((n) => ({ src: `${E}/olimpet-2026/recap/clip${n}.mp4`, poster: `${E}/olimpet-2026/recap/clip${n}.jpg` })),
  },
  'ev-5': {
    photos: range(11).map((n) => `${E}/wonju-2026/recap/photo-${pad(n)}.webp`),
    videos: range(14).map((n) => ({ src: `${MEDIA}/events/wonju-2026/recap/clip-${pad(n)}.mp4`, poster: `${E}/wonju-2026/recap/clip-${pad(n)}-poster.webp` })),
  },
};

// 끝난 행사 진행 요약 — 코덱스 작성(작업기록/codex-끝난행사-진행요약.md), Claude 사실 검토
const SUMMARY: Record<string, { summary: string[]; organizer?: string }> = {
  'ev-1': { summary: ["고성 썬베드비치에서 진행했어요", "반려동물 동반 프라이빗 해변", "반려동물 바다 입수가 가능했어요"] },
  'ev-2': { summary: ["강원 고성에서 진행했어요", "반려견과 함께 미션 트레킹", "고성 해변에서 힐링 비치", "보호자와 반려견이 함께 걸었어요"] },
  'ev-3': { summary: ["고성 세계잼버리 수련장에서 캠핑", "도그쇼·마켓·체험 프로그램", "오프리쉬 놀이터와 웰니스 클래스", "인디밴드·이박사 공연과 캠프파이어", "야외 영화와 브랜드 마켓"] },
  'ev-4': { summary: ["강릉종합운동장 야외공연장에서 열렸어요", "국가대표 도그쇼와 펫캐스트라 공연", "오프리쉬 놀이터와 반려동물 운동회", "체험부스·플리마켓·스탬프 투어", "무료 건강검진과 동물등록"], organizer: '주최 강릉시 · 주관 사단법인 강원도반려동물협회' },
  'ev-5': { summary: ["원주천 로아노크광장에서 열렸어요", "웰니스 클래스와 헬스케어 존", "오프리쉬 놀이터와 무대 공연", "스탬프 투어와 미니게임", "셀러부스·체험부스·포토존"], organizer: '주최 원주시 · 주관 사단법인 강원도반려동물협회' },
  'ev-7': { summary: ["원주시 거주 보호자 대상 산책 교육", "문제행동이 있는 반려견과 함께했어요", "선정된 참여자와 교육 4회를 마쳤어요", "10월 4일·11일·18일, 11월 1일 진행"], organizer: '주최 원주시 · 주관 사단법인 강원도반려동물협회' },
  'ev-8': { summary: ["가평 음악역 1939에서 열렸어요", "멍다방 신청곡·빙고·댕댕자랑", "어쿠스틱 라이브와 7080 공연", "샴푸·치약·케이크 만들기 워크숍", "건강검진·입양 상담·피크닉존"] },
};

// 행사 ↔ 사진 폴더 슬러그 (public/images/events/<슬러그>/recap)
const RECAP_SLUG: Record<string, string> = {
  'ev-8': 'gapyeong-2026',
};

// 행사 소개 본문 — 2026-12-07 DB로 이전 완료(scripts/migrate-intro-to-db.mjs). 이제 DB(관리자 수정)가 우선이고,
// intro-copy.json은 DB 값이 비었을 때만 쓰는 예비 문구.
export function introFor(key: string, dbDesc?: string): string | undefined {
  return dbDesc?.trim() ? dbDesc : (introCopy as Record<string, string>)[key];
}

export function programsFor(key: string): string[] {
  return (programChips as Record<string, string[]>)[key] ?? [];
}

export function eventRecord(key: string): EventRecord {
  const auto = (recapMedia as Record<string, EventRecord>)[RECAP_SLUG[key] ?? ''];
  const base = EVENT_RECORDS[key] ?? {};
  return {
    photos: base.photos ?? (auto?.photos?.length ? auto.photos : undefined),
    videos: base.videos ?? (auto?.videos?.length ? auto.videos : undefined),
    ...SUMMARY[key],
  };
}
