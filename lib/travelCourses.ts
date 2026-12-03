// 강원 반려 여행 추천 코스 — /travel(TravelContent)과 홈(TravelCourses)이 같이 쓰는 단일 소스.
// 홈 카드는 스톡 이미지(cover) 대신 협회가 직접 찍은 사진(HOME_COURSES)을 쓴다.

export const COURSES = [
  {
    id: 'gangneung',
    title: '강릉 1박2일',
    subtitle: '트레킹 + 경포 호캉스',
    duration: '1박2일', theme: '액티브', distance: '약 80km',
    tags: ['트레킹', '5성급 호텔', '해변', '반려견 식당'],
    cover: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&q=80',
    color: '#06b6d4',
    days: [
      {
        label: 'DAY 1',
        stops: [
          { time: '09:00', place: '바우길 선자령 코스', icon: '🥾', tip: '해발 1,157m, 평탄한 능선길. 이른 아침 출발 추천 (주차 무료).' },
          { time: '13:00', place: '그릴웍스', icon: '🍖', tip: '전 견종 실내 동반 가능한 정통 텍사스 바베큐 레스토랑.' },
          { time: '15:00', place: '체크이스트 카페', icon: '☕', tip: '사천해변 뷰, 감성 인테리어. 반려견 전용 간식 판매.' },
          { time: '17:00', place: '세인트존스호텔 체크인', icon: '🏨', tip: '경포해변 5성급. 체중 제한 없음, 반려견 전용 어메니티 제공.' },
        ],
      },
      {
        label: 'DAY 2',
        stops: [
          { time: '07:30', place: '경포해변 일출 산책', icon: '🌊', tip: '이른 아침 고요한 해변. 비성수기엔 목줄 완화 구역 있음.' },
          { time: '10:00', place: '강릉 중앙시장 구경', icon: '🛒', tip: '반려견 동반으로 시장 외곽 둘러보기.' },
          { time: '12:00', place: '귀가', icon: '🚗', tip: '서울까지 약 2시간 30분.' },
        ],
      },
    ],
  },
  {
    id: 'sokcho-yangyang',
    title: '속초·양양 당일치기',
    subtitle: '영랑호 산책 + 해변 + 서핑 마을',
    duration: '당일', theme: '힐링', distance: '약 60km',
    tags: ['해변', '공원', '반려견 놀이터', '서핑 마을'],
    cover: 'https://images.unsplash.com/photo-1560807707-8cc77767d783?w=800&q=80',
    color: '#12B0A3',
    days: [
      {
        label: '코스',
        stops: [
          { time: '09:00', place: '영랑호 반려견 놀이터', icon: '🐾', tip: '소·대형 분리 운동장, 어질리티 시설. 무료 주차.' },
          { time: '11:00', place: '설악해맞이공원', icon: '🌊', tip: '모래사장에서 자유롭게 뛰어놀기. 비성수기 비교적 한적.' },
          { time: '13:00', place: '청초호 수변공원', icon: '🍱', tip: '도시락 피크닉 또는 근처 반려견 동반 식당 이용.' },
          { time: '15:00', place: '인구해변 (양양)', icon: '🏄', tip: '서퍼와 강아지가 공존하는 이국적 분위기. 주변 반려견 카페 다수.' },
          { time: '17:00', place: '귀가', icon: '🚗', tip: '서울까지 약 2시간 30분 (고속도로).' },
        ],
      },
    ],
  },
  {
    id: 'chuncheon',
    title: '춘천 당일치기',
    subtitle: '강아지숲 + 소양강 + 레일바이크',
    duration: '당일', theme: '체험', distance: '약 40km',
    tags: ['테마파크', '레일바이크', '산책'],
    cover: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=800&q=80',
    color: '#3b82f6',
    days: [
      {
        label: '코스',
        stops: [
          { time: '10:00', place: '강아지숲 테마파크', icon: '🌲', tip: '3만 평 자연 숲. 리드줄 없는 대·소형 운동장, 노즈워크 산책로, 수영장. 월 휴무.' },
          { time: '13:30', place: '근처 레스토랑 점심', icon: '🍽️', tip: '강아지숲 주변 반려견 동반 카페 및 레스토랑 이용.' },
          { time: '15:00', place: '경강레일바이크 (강촌)', icon: '🚂', tip: '펫바이크 운영 (10kg 이하, 2마리). 북한강 철교 위 7.2km 코스.' },
          { time: '17:00', place: '소양강댐 산책', icon: '🌊', tip: '댐 주변 공원에서 여유로운 마무리 산책.' },
          { time: '18:30', place: '귀가', icon: '🚗', tip: '서울까지 약 1시간 30분.' },
        ],
      },
    ],
  },
  {
    id: 'pyeongchang',
    title: '대관령·평창 1박2일',
    subtitle: '하늘목장 + 눈·별 리조트 힐링',
    duration: '1박2일', theme: '힐링', distance: '약 120km',
    tags: ['목장체험', '리조트', '설원', '별 관측'],
    cover: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&q=80',
    color: '#64748b',
    days: [
      {
        label: 'DAY 1',
        stops: [
          { time: '10:00', place: '하늘목장', icon: '🐄', tip: '해발 1,000m 목장. 반려견 목줄 필수, 넓은 초원 산책. 입장료 有.' },
          { time: '13:00', place: '대관령 주변 점심', icon: '🍽️', tip: '대관령면 반려견 동반 식당.' },
          { time: '15:00', place: '휘닉스파크 체크인', icon: '🏔️', tip: '펫 전용 객실 운영. 애견하우스·배변패드 등 어메니티 제공.' },
          { time: '저녁', place: '리조트 내 별 관측', icon: '⭐', tip: '대관령 청정 하늘에서 반려견과 함께 별 감상.' },
        ],
      },
      {
        label: 'DAY 2',
        stops: [
          { time: '09:00', place: '리조트 주변 산책', icon: '🥾', tip: '고원 청정 공기 속 반려견과 모닝 산책.' },
          { time: '11:00', place: '이효석문화마을', icon: '🌿', tip: '메밀꽃밭 주변 산책 (계절 따라 다름).' },
          { time: '13:00', place: '귀가', icon: '🚗', tip: '서울까지 약 2시간.' },
        ],
      },
    ],
  },
  {
    id: 'east-coast',
    title: '동해안 그랜드 투어 2박3일',
    subtitle: '고성 → 속초 → 강릉 남북 종단',
    duration: '2박3일', theme: '드라이브', distance: '약 200km',
    tags: ['해변', '트레킹', '호텔', '레일바이크', '해수욕'],
    cover: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=800&q=80',
    color: '#2CC7BC',
    days: [
      {
        label: 'DAY 1 · 고성',
        stops: [
          { time: '오전', place: '화진포 해수욕장', icon: '🌊', tip: '국내 최북단 청정 해변. 반려견 동반 산책 가능.' },
          { time: '오후', place: '건봉사 주변 산책', icon: '🏔️', tip: '천년 고찰 주변 청정 산림. 목줄 필수.' },
          { time: '저녁', place: '속초 숙박', icon: '🏨', tip: '속초 반려동물 동반 숙소 이용.' },
        ],
      },
      {
        label: 'DAY 2 · 속초',
        stops: [
          { time: '오전', place: '영랑호 + 설악해맞이공원', icon: '🌊', tip: '속초 핵심 코스. 반려견 놀이터 + 해변 산책.' },
          { time: '오후', place: '청초호 산책 + 속초 해장국', icon: '🍲', tip: '속초 시내 구경. 반려견 동반 식당 이용.' },
          { time: '저녁', place: '강릉 이동·숙박', icon: '🏨', tip: '세인트존스호텔 또는 강릉 반려견 펜션.' },
        ],
      },
      {
        label: 'DAY 3 · 강릉',
        stops: [
          { time: '오전', place: '선자령 트레킹 (단축 코스)', icon: '🥾', tip: '체력에 맞게 선자령 일부 코스 탐방.' },
          { time: '점심', place: '그릴웍스', icon: '🍖', tip: '전 견종 동반 가능. 강릉 대표 반려견 레스토랑.' },
          { time: '귀가', place: '경강고속도로', icon: '🚗', tip: '서울까지 약 2시간 30분.' },
        ],
      },
    ],
  },
];

export type TravelCourse = (typeof COURSES)[number];

// 홈 '강원 반려 여행 코스' 섹션에 노출할 코스와 협회 촬영 사진 (지역이 맞는 행사 사진)
export const HOME_COURSES: { id: TravelCourse['id']; photo: string; alt: string }[] = [
  { id: 'gangneung',       photo: '/images/events/gangwon-fest-2023/04.webp',  alt: '강릉 올림펫 잔디밭을 걷는 하얀 반려견' },
  { id: 'sokcho-yangyang', photo: '/images/events/sunbed-gosung-2025/08.webp', alt: '동해 바다 위 카약' },
  { id: 'east-coast',      photo: '/images/events/gosung-trek-2025/01.webp',   alt: '고성 숲길을 반려견과 걷는 참가자' },
];
