// 강원 야간 응급 거점 — /travel 카드와 무료 회원 '우리 동네 병원' 저장이 같이 쓰는 단일 소스.
export const NIGHT_VETS = [
  {
    id: 'chuncheon',
    region: '춘천 · 영서 북부',
    name: '강원대 수의과대학 응급의료센터',
    phone: '033-250-8206',
    hours: '월~토 21:00~익일 09:00 · 일 24시간',
    note: null,
    official: true,
  },
  {
    id: 'wonju',
    region: '원주 · 영서 남부',
    name: '원주24시스카이동물메디컬센터',
    phone: '033-813-9975',
    hours: '24시간 운영 · 출발 전 전화 필수',
    note: null,
    official: false,
  },
  {
    id: 'gangneung',
    region: '강릉 · 영동',
    name: '보듬동물병원',
    phone: '033-655-7975',
    hours: '09:00~21:00 · 19시 이후 전화 예약 필수',
    note: '밤 9시 이후는 전화로 가능 여부 확인 — 심야 상주 체계 아님',
    official: false,
  },
];
