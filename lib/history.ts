// 협회 연혁 (2026-12 개편). 문구: 코덱스 초안(gwaa-review/codex-history-critique.md) 기준, 기록문 톤·한 줄.
// 원칙: 확인된 사실만 노출. 확인 안 된 회차·월·주최·참가 인원은 빼 두고, 수현 확인 후 채운다(gwaa-review/history-plan.md 질문 1~5).
// 행사별 참가 인원은 근거 확인 전까지 표기하지 않는다. 누적 참가자 4만명+만 사용.

export type HistoryKind = '축제' | '교육' | '공익' | '협약';

export type HistoryItem = {
  date: string; // 'YYYY.MM' | 'YYYY.MM–MM' | 'YYYY'
  title: string;
  host?: string; // 주최·주관 — 확인된 것만
  place: string;
  kind: HistoryKind;
};

export const MILESTONES: { year: string; text: string }[] = [
  { year: '2021', text: '강원도반려동물협회 출범, 제1회 강원도반려동물문화축제 개최' },
  { year: '2023', text: '강릉시와 반려동물 재난 대비 업무협약, 안전키트 전달' },
  { year: '2024', text: '원주시 반려견 이동식 운동장·반려가족 맞춤교육 운영' },
  { year: '2025', text: '원주시 반려견 산책교육 햅삐 산책크루 시작' },
];

export const HISTORY: { year: number; items: HistoryItem[] }[] = [
  {
    year: 2026,
    items: [
      { date: '2026', title: '제1회 청주시 반려동물 문화행사 「학교종이댕댕댕」', place: '청주', kind: '축제' },
      { date: '2026', title: '원주시 반려견 산책교육 햅삐 산책크루', place: '원주', kind: '교육' },
    ],
  },
  {
    year: 2025,
    items: [
      { date: '2025.10–12', title: '가평군 유기견 사회화 교육 및 입양홍보 사업', place: '가평', kind: '공익' },
      { date: '2025.10', title: '제3회 강릉시반려동물문화축제 「올림펫」', place: '강릉', kind: '축제' },
      { date: '2025.10', title: 'Mission Dog Trekking 2025', place: '고성', kind: '축제' },
      { date: '2025.08', title: 'Beach Yoga 2025 고성', place: '고성', kind: '축제' },
      { date: '2025.06', title: '2025 활짝펫', place: '가평', kind: '축제' },
      { date: '2025.05–11', title: '원주시 반려견 산책교육 햅삐 산책크루 1·2기', place: '원주', kind: '교육' },
    ],
  },
  {
    year: 2024,
    items: [
      { date: '2024.12', title: '공존거리 0cm — Small Forum for Pets', place: '원주', kind: '공익' },
      { date: '2024.10', title: '제2회 강릉시반려동물문화축제 「올림펫」', host: '강릉시 주최 · 협회 주관', place: '강릉', kind: '축제' },
      { date: '2024.10', title: '제2회 원주시 반려동물문화행사 「펫밀리」', place: '원주', kind: '축제' },
      { date: '2024', title: '삼척해안 반려견 트레킹 & 페스타', place: '삼척', kind: '축제' },
      { date: '2024.06', title: '댕댕플로깅 인식개선 캠페인', place: '강원', kind: '공익' },
      { date: '2024.05–10', title: '원주시 반려견 이동식 운동장 (8회)', place: '원주', kind: '공익' },
      { date: '2024.05–10', title: '원주시 반려가족을 위한 맞춤교육 (8회)', place: '원주', kind: '교육' },
      { date: '2024.04', title: '강원도반려동물문화축제', place: '강릉', kind: '축제' },
      { date: '2024.04', title: '강원도반려동물협회 문화축제', place: '원주', kind: '축제' },
    ],
  },
  {
    year: 2023,
    items: [
      { date: '2023.10', title: '제1회 강릉시반려동물문화축제 「올림펫」', place: '강릉', kind: '축제' },
      { date: '2023.06', title: '반려동물 재난위기 대비 가이드북 배포', place: '강원', kind: '공익' },
      { date: '2023.06', title: '반려동물 취창업 특강', place: '원주', kind: '교육' },
      { date: '2023.04', title: '강릉시와 반려동물 재난 대비 업무협약, 안전키트 전달', place: '강릉', kind: '협약' },
      { date: '2023.03–05', title: '댕댕플로깅 유니브 서포터즈 1기 (상지대·한라대)', place: '원주', kind: '공익' },
      { date: '2023.01', title: '인제에코페스티벌 반려동물사진전', place: '인제', kind: '축제' },
    ],
  },
  {
    year: 2022,
    items: [
      { date: '2022.11', title: '전국댕댕자랑 반려동물 사진공모전', place: '원주·온라인', kind: '축제' },
      { date: '2022.05–09', title: '펫티켓 플로깅 캠페인 (한국승강기안전공단 협력)', place: '원주', kind: '공익' },
    ],
  },
  {
    year: 2021,
    items: [{ date: '2021.11', title: '제1회 강원도반려동물문화축제', place: '원주', kind: '축제' }],
  },
];
