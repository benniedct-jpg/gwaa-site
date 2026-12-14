// 협회 연혁 (2026-12 개편). 원본: 클로드 두뇌/10_프로젝트/GWAA-연혁·행사DB/결과물/행사대장.md (2026-12-04 수현 확인).
// 표기: 회차(제N회) 쓰지 않고 연도로 구분. 지자체 행사는 'YYYY [지자체] 반려동물 문화행사 「행사명」'.
// 문구: 코덱스 초안(gwaa-review/codex-history-critique.md) 기준, 기록문 톤·한 줄.
// 원칙: 확인된 사실만 노출. 확인 안 된 회차·월·주최·참가 인원은 빼 두고, 수현 확인 후 채운다.
// 행사별 참가 인원은 근거 확인 전까지 표기하지 않는다. 누적 참가자 4만명+만 사용.
// [확인 필요] 대표 변경(김수현→이지영) 취임 연월 — 법인 등기 확인 필요 (codex-hist-1.md)
// [확인 필요] 핫도그앱 협약 날짜·명칭 — 공개 자료로 확인 불가 (codex-hist-3.md)
// [확인 필요] 사단법인 등록 연월 — 사업자 등록일 2022-07-27 (참고값, 법인 등기일과 다를 수 있음)

export type HistoryKind = '축제' | '교육' | '공익' | '협약';

export type HistoryItem = {
  date: string; // 'YYYY.MM' | 'YYYY.MM–MM' | 'YYYY'
  title: string;
  host?: string; // 주최·주관 — 확인된 것만
  place: string;
  kind: HistoryKind;
};

export const MILESTONES: { year: string; text: string }[] = [
  { year: '2021', text: '강원도반려동물협회 첫 자체 행사, 강원도반려동물문화축제 개최' },
  { year: '2022', text: '강릉시와 업무협약, 재난 대비 안전키트 전달' },
  { year: '2023', text: '강릉시 반려동물 문화행사 「올림펫」 시작' },
  { year: '2025', text: '원주시 반려견 산책교육 「햅삐 산책크루」 시작' },
];

export const HISTORY: { year: number; items: HistoryItem[] }[] = [
  {
    year: 2026,
    items: [
      { date: '2026.11', title: '2026 가평군 반려동물 문화교육 행사 「멍춘선 1939」', place: '가평', kind: '교육' },
      { date: '2026.10–11', title: '2026 원주시 반려견 산책교육 「햅삐 산책크루」 2기', host: '원주시 주최 · 협회 주관', place: '원주', kind: '교육' },
      { date: '2026.10', title: '2026 원주시 반려동물 문화행사 「웰니스클럽」', host: '원주시 주최 · 협회 주관', place: '원주', kind: '축제' },
      { date: '2026.09', title: '2026 강릉시 반려동물 문화행사 「올림펫」', host: '강릉시 주최 · 협회 주관', place: '강릉', kind: '축제' },
      { date: '2026.09', title: '2026 Camping with Petscout', place: '강원', kind: '축제' },
      { date: '2026.07–08', title: '고성 썬베드비치 — 반려견 동반 해변 (웰니스고성과 함께)', place: '고성', kind: '축제' },
      { date: '2026.07', title: '2026 고성군 동물보호센터 방문 및 반려견 양치껌 기부', place: '고성', kind: '공익' },
      { date: '2026.07', title: '2026 고성 미션트레킹 & 힐링 비치 (웰니스고성과 함께)', place: '고성', kind: '축제' },
      { date: '2026.06–07', title: '2026 원주시 반려견 산책교육 「햅삐 산책크루」 1기', host: '원주시 주최 · 협회 주관', place: '원주', kind: '교육' },
      { date: '2026', title: '2026 청주시 반려동물 문화행사 「학교종이댕댕댕」', place: '청주', kind: '축제' },
    ],
  },
  {
    year: 2025,
    items: [
      { date: '2025.10–12', title: '가평군 유기견 사회화 교육 및 입양홍보', place: '가평', kind: '공익' },
      { date: '2025.10', title: 'Mission Dog Trekking 2025 (웰니스고성과 함께)', place: '고성', kind: '축제' },
      { date: '2025.10', title: '2025 원주시 반려동물 문화행사 「애니멀대학교」', place: '원주', kind: '축제' },
      { date: '2025.09', title: '2025 강릉시 반려동물 문화행사 「올림펫」', host: '강릉시 주최 · 협회 주관', place: '강릉', kind: '축제' },
      { date: '2025.08', title: '고성 해변요가 (웰니스고성과 함께)', place: '고성', kind: '축제' },
      { date: '2025', title: '고성 썬베드비치 — 반려견 동반 해변 (웰니스고성과 함께)', place: '고성', kind: '축제' },
      { date: '2025.06', title: '2025 가평군 반려동물 문화축제 「활짝펫」', place: '가평', kind: '축제' },
      { date: '2025', title: '2025 원주시 반려견 산책교육 「햅삐 산책크루」 1기 · 2기', place: '원주', kind: '교육' },
      { date: '2025', title: '원주 댕댕방범대', place: '원주', kind: '공익' },
    ],
  },
  {
    year: 2024,
    items: [
      { date: '2024.12', title: '공존거리 0cm — Small Forum for Pets', place: '원주', kind: '공익' },
      { date: '2024 겨울', title: '2024 원주시 반려동물 문화행사 「댕댕크루전」', place: '원주 기업도시', kind: '축제' },
      { date: '2024.10', title: '2024 강릉시 반려동물 문화행사 「올림펫」', host: '강릉시 주최 · 협회 주관', place: '강릉', kind: '축제' },
      { date: '2024.10', title: '2024 원주시 반려동물 문화행사 「다함께 펫밀리」', place: '원주', kind: '축제' },
      { date: '2024', title: '삼척해안 반려견 트레킹 & 페스타 (2회)', place: '삼척', kind: '축제' },
      { date: '2024.06', title: '댕댕플로깅 인식개선 캠페인', place: '강원', kind: '공익' },
      { date: '2024.05–10', title: '원주시 이동식 반려견 운동장 (8회)', place: '원주', kind: '공익' },
      { date: '2024.05–10', title: '원주시 반려견 행동교정 교육 (8회)', place: '원주', kind: '교육' },
    ],
  },
  {
    year: 2023,
    items: [
      { date: '2023.10', title: '2023 강릉시 반려동물 문화행사 「올림펫」', place: '강릉', kind: '축제' },
      { date: '2023.06', title: '반려동물 재난위기 대비 가이드북 배포', place: '강원', kind: '공익' },
      { date: '2023.06', title: '신중장년 반려동물 취창업 특강', place: '원주', kind: '교육' },
      { date: '2023', title: '댕댕플로깅 유니브 서포터즈 1기 · 2기 · 3기 (상지대·한라대)', place: '원주', kind: '공익' },
      { date: '2023.01', title: '인제에코페스티벌 반려동물사진전', place: '인제', kind: '축제' },
    ],
  },
  {
    year: 2022,
    items: [
      { date: '2022.11', title: '전국댕댕자랑 반려동물 사진공모전', place: '원주·온라인', kind: '축제' },
      { date: '2022', title: '강릉시와 업무협약 (재난 대비 안전키트 등)', place: '강릉', kind: '협약' },
      { date: '2022', title: '반려동물 펫푸드 쿠킹클래스 (4회)', place: '원주', kind: '교육' },
      { date: '2022.05–09', title: '펫티켓 플로깅 캠페인 (한국승강기안전공단 협력)', place: '원주', kind: '공익' },
    ],
  },
  {
    year: 2021,
    items: [{ date: '2021.11', title: '2021 강원도반려동물문화축제 — 협회 최초 자체 행사', place: '원주', kind: '축제' }],
  },
];
