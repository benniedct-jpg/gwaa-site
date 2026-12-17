import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getEventCard, parseId } from '@/lib/events/serverLookup';
import { effectiveStatus } from '@/lib/eventStatus';
import { EventCard } from '@/types';
import EventDetailClient from './EventDetailClient';

export const revalidate = 60;

const SITE = 'https://gwaa.or.kr';

// 행사 로딩 (본문·메타데이터 공용). 메타데이터는 조회 실패 때도 페이지를 깨지 않게 null로 받는다
async function getEventSafe(raw: string): Promise<EventCard | null> {
  const parsed = parseId(raw);
  if (!parsed) return null;
  try { return await getEventCard(parsed.id); } catch { return null; }
}

// 행사별 SEO 보강값 (정밀 Event 리치결과용 · 날짜/장소/가격/큐레이션설명/FAQ) — 필요 행사만 등록
type EventSeo = {
  start?: string; end?: string; venue?: string; address?: string; price?: number;
  region?: string; desc?: string; faqs?: { q: string; a: string }[];
  host?: string; // 주최 기관(지자체). 협회는 주관으로 함께 표기
};
const EVENT_SEO: Record<number, EventSeo> = {
  5: {
    start: '2026-10-17T10:00:00+09:00', end: '2026-10-17T17:00:00+09:00',
    host: '원주시', venue: '로아노크광장', address: '강원특별자치도 원주시 봉산동 899-2', price: 0, region: '강원 원주',
    desc: '10월 17일(토) 원주 로아노크광장 반려동물 문화행사 웰니스클럽 — 웰니스 클래스, 오프리쉬 놀이터, 스탬프 투어, 셀러부스 18팀. 입장 무료. 주최 원주시·주관 GWAA.',
    faqs: [
      { q: '2026 웰니스클럽은 언제, 어디서 열렸나요?', a: '2026년 10월 17일(토) 10:00~17:00, 강원 원주 로아노크광장(원주시 봉산동 899-2) 일원에서 열렸어요.' },
      { q: '참가비가 있었나요?', a: '입장료는 무료였어요. 누구나 참여할 수 있는 원주시 반려동물 문화행사였어요.' },
      { q: '어떤 프로그램이 있었나요?', a: '웰니스 클래스, 오프리쉬 놀이터, 미니게임 스탬프 투어, 셀러부스 18팀, 무료 건강검진, 어질리티 도그쇼, 핸드팬 연주, 어쿠스틱 공연, 푸드트럭 등이 운영됐어요.' },
      { q: '반려동물이 없어도 참여할 수 있나요?', a: '네. 반려동물이 없어도 함께할 수 있었어요. 반려인과 시민 모두를 위한 행사였어요.' },
      { q: '프리마켓 셀러로 참여할 수 있나요?', a: '해당 행사의 셀러 모집은 마감됐어요. 행사 사진과 기록을 확인해 주세요.' },
    ],
  },
  4: {
    start: '2026-09-13T10:00:00+09:00', end: '2026-09-13T17:00:00+09:00',
    host: '강릉시', venue: '강릉종합운동장 야외공연장', address: '강원특별자치도 강릉시', price: 0, region: '강원 강릉',
    desc: '9월 13일(일), 강원 강릉. 2026 강릉시 반려동물 문화행사 「올림펫」 — 독스포츠 국가대표 도그쇼, 펫캐스트라 콘서트, 반려동물 운동회, 오프리쉬 놀이터, 프리마켓·체험부스, 무료 건강검진·동물등록. 누구나 무료 참여. 주최 강릉시·주관 GWAA.',
    faqs: [
      { q: '2026 올림펫은 언제, 어디서 열렸나요?', a: '2026년 9월 13일(일) 10:00~17:00, 강릉종합운동장 야외공연장에서 열렸어요.' },
      { q: '참가비가 있었나요?', a: '입장료는 무료였어요. 누구나 참여할 수 있는 강릉시 반려동물 문화행사였어요.' },
      { q: '어떤 프로그램이 있었나요?', a: '독스포츠 국가대표 도그쇼, 펫캐스트라 콘서트, 반려동물 운동회, 오프리쉬 놀이터, 프리마켓·체험부스, 미니게임, 포토존, 무료 건강검진·동물등록, ESG 아나바다·펫티켓 후원 캠페인 등이 진행됐어요.' },
      { q: '올림펫 프로그램 시간표는 어떻게 되었나요?', a: '11:00 프리스비&IGP, 12:00 국가대표 어질리티 쇼&체험, 13:00 미니게임, 14:00 개막식, 14:10 프리스비&IGP(2), 15:00 어질리티 쇼(2), 16:00 미니게임(2), 16:30 기다리개 대회 순으로 진행됐고, 셀러부스·체험부스·오프리쉬·아나바다·펫티켓 후원은 상시 운영됐어요.' },
      { q: '오프리쉬(목줄 풀기) 놀이터에는 어떤 프로그램이 있었나요?', a: '어질리티(소·중형견 15kg 미만 / 대형견 15kg 이상), 반려견 축구, 노즈워크(최대 10분·기본 간식 제공, 알레르기 시 개인간식 필참), 단독 프라이빗·소규모 사회화 오프리쉬 등 테마별 오프리쉬 놀이터가 운영됐어요.' },
      { q: '스탬프 투어 경품 이벤트는 어떻게 참여했나요?', a: '똥 던지기·2m를 맞춰라·반려견 야바위·포토존 인증샷·오프리쉬존 이용·펫티켓 후원 참여 6개 미션의 스탬프를 모두 모아 경품존에서 리플렛을 제시하면 뽑기로 경품을 받을 수 있었어요.' },
      { q: '올림펫 릴스 콘테스트 상금과 참여 방법은?', a: '올림펫 현장에서 촬영한 릴스 영상을 GWAA 공식 인스타그램으로 DM 전송하는 방식이었어요. 협회 심사(창의성·현장감·반려동물 매력)로 1등을 선정해 상금 50만원과 GWAA 공식 크리에이터 초청 기회를 드렸어요. 마감은 9월 14일(월) 24:00, 발표는 9월 셋째 주였어요.' },
      { q: '프리마켓 셀러로 참여할 수 있나요?', a: '해당 행사의 셀러 모집은 마감됐어요. 행사 사진과 기록을 확인해 주세요.' },
    ],
  },
  8: {
    start: '2026-11-14T11:00:00+09:00', end: '2026-11-14T17:00:00+09:00',
    host: '가평군', venue: '가평뮤직빌리지 음악역 1939', address: '경기도 가평군 가평읍 가평역길 12', price: 0, region: '경기 가평',
    desc: '11월 14일(토) 가평 음악역 1939 — 레트로 바이닐 음악과 반려견이 함께한 하루. 멍다방 신청곡·어쿠스틱 라이브·7080 공연·빙고·댕댕자랑, 무료 체험 워크숍(샴푸·치약·케이크·달고나 만들기), 셀러부스·푸드트럭·피크닉존. 입장 무료. 주최 가평군·주관 GWAA.',
    faqs: [
      { q: '멍춘선 1939는 언제, 어디서 열리나요?', a: '2026년 11월 14일(토) 11:00~17:00, 경기도 가평 가평뮤직빌리지 음악역 1939(구 가평역 터)에서 열립니다.' },
      { q: '입장료가 있나요?', a: '입장 무료입니다. 반려동물이 없어도 누구나 참여할 수 있습니다.' },
      { q: '어떤 프로그램이 있었나요?', a: '멍다방 신청곡(11:30), 빙고게임(12:30), 어쿠스틱 라이브 열차(13:30), 댕댕자랑(14:30), 댕댕 OX 퀴즈(15:00), 7080 라이브(15:30)가 진행됐어요. 상시로 반려견 샴푸·치약·케이크·달고나 만들기 체험, 건강검진, 유기견 입양 상담, 셀러부스, 책방 코너, 푸드트럭, 피크닉존이 운영됐어요.' },
      { q: '무료 체험 워크숍은 어떻게 참여했나요?', a: 'gwaa.or.kr/events/8 에서 사전예약을 받았어요. 현장 선착순이었고, 사전 신청 시 자리를 우선 배정했어요.' },
      { q: '반려동물이 없어도 함께할 수 있었나요?', a: '네. 반려동물 없이도 함께할 수 있었어요. 레트로 음악 공연과 체험부스, 푸드트럭 등은 모두 무료였어요.' },
      { q: '주차 및 교통 안내는 어떻게 되었나요?', a: '가평뮤직빌리지 음악역 1939는 옛 가평역 터에 위치해 있었어요. 자세한 교통 및 주차 안내는 행사 전날 안내 문자로 전달했어요.' },
    ],
  },
  3: {
    start: '2026-09-04T13:00:00+09:00', end: '2026-09-06T15:00:00+09:00',
    venue: '고성 세계잼버리수련장', address: '강원특별자치도 고성군 토성면 잼버리로 244',
    region: '강원 고성',
    desc: '2026년 9월 4–6일, 강원 고성에서 열린 반려견 동반 캠핑 페스티벌 「Camping with Petscout」 현장 후기. 인디밴드·이박사 라이브, 숲속 사우나, 웰니스 클래스, 오프리쉬까지 — 180여 팀이 함께한 사흘의 기록. GWAA.',
    faqs: [
      { q: '2026 Camping with Petscout는 언제, 어디서 열렸나요?', a: '2026년 9월 4일부터 6일까지, 강원 고성 세계잼버리수련장에서 열렸습니다.' },
      { q: '어떤 프로그램이 있었나요?', a: '인디밴드·이박사 라이브 공연, 캠프파이어, 숲속 사우나, 웰니스 클래스, 반려견 오프리쉬, 도그쇼, 마켓·체험부스 등이 진행됐습니다.' },
    ],
  },
};

function absUrl(path?: string): string | undefined {
  if (!path) return undefined;
  return path.startsWith('http') ? path : `${SITE}${path.startsWith('/') ? '' : '/'}${path}`;
}
function cleanLoc(loc?: string): string {
  // "캠핑 · 강원도" → "강원도" 처럼 지역만 추출(장소 강조)
  if (!loc) return '';
  const parts = loc.split('·').map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || loc.trim();
}

// ── 행사별 동적 메타데이터 (§E 규칙: 행사명·지역·혜택 강조 / 협회 주소 미노출) ──
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const event = await getEventSafe(id);
  if (!event) return { title: '행사를 찾을 수 없어요 | 강원도반려동물협회', robots: { index: false, follow: true } };

  const seo = EVENT_SEO[Number(id)] || {};
  const region = seo.region || cleanLoc(event.loc);
  const title = `GWAA ${event.title}${region ? ` — ${region}` : ''} | 강원도반려동물협회`;
  const desc = (seo.desc || event.desc || 'GWAA가 기획한 반려동물 문화행사. 자세한 내용은 페이지에서 확인하세요.')
    .replace(/\s+/g, ' ').trim().slice(0, 155);
  const img = absUrl(event.imageData || (Array.isArray(event.images) ? event.images[0] : undefined));
  const canonical = `/events/${id}`;

  return {
    title,
    description: desc,
    keywords: ['GWAA', event.title, region, '강원도반려동물협회', '반려견 동반 캠핑', '반려동물 축제', '반려견 여행', '웰컴키트'].filter(Boolean).join(','),
    alternates: { canonical },
    openGraph: {
      title, description: desc, url: `${SITE}${canonical}`,
      siteName: 'GWAA 강원도반려동물협회', locale: 'ko_KR', type: 'article',
      images: img ? [{ url: img }] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description: desc, images: img ? [img] : undefined },
  };
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = parseId(id);
  if (!parsed) notFound();
  // '/events/0008' 같은 다른 표기는 정식 주소로 모은다
  if (!parsed.canonical) permanentRedirect(`/events/${parsed.id}`);
  const numId = parsed.id;
  const event = await getEventCard(numId);
  if (!event) notFound();

  // ── Event 구조화데이터(JSON-LD) — 화면에 있는 확인된 사실만 (행사 장소·명·주최) ──
  const seo = EVENT_SEO[numId] || {};
  const url = `${SITE}/events/${numId}`;
  const img = absUrl(event.imageData || (Array.isArray(event.images) ? event.images[0] : undefined));
  // 날짜: EVENT_SEO(시각까지 확인) 우선 → DB start_date/end_date는 날짜만(시각을 지어내지 않는다)
  const startDate = seo.start || event.startDate || undefined;
  const endDate = seo.end || event.endDate || undefined;
  const ended = effectiveStatus(event) === 'ended';
  const place = seo.venue || cleanLoc(event.loc);
  const gwaa = { '@type': 'Organization', name: '사단법인 강원도반려동물협회 (GWAA)', url: SITE };
  const jsonLd: Record<string, unknown> = {
    '@type': 'Event',
    name: event.title,
    description: (event.desc || '').replace(/\s+/g, ' ').trim().slice(0, 300) || undefined,
    url,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    ...(img ? { image: [img] } : {}),
    ...(place ? {
      location: {
        '@type': 'Place',
        name: place,
        ...(seo.address ? { address: seo.address } : {}),
      },
    } : {}),
    // 지자체가 주최하고 협회가 주관한 행사는 둘 다 적는다
    organizer: seo.host ? [{ '@type': 'GovernmentOrganization', name: seo.host }, gwaa] : gwaa,
    // 끝난 행사는 참가 신청 정보(Offer)를 내지 않는다
    ...(seo.price != null && !ended ? {
      offers: {
        '@type': 'Offer', price: seo.price, priceCurrency: 'KRW',
        url, availability: 'https://schema.org/InStock',
      },
    } : {}),
  };
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: SITE },
      { '@type': 'ListItem', position: 2, name: '행사', item: `${SITE}/events` },
      { '@type': 'ListItem', position: 3, name: event.title, item: url },
    ],
  };
  const ld = (o: object) => JSON.stringify(o).replace(/</g, '\\u003c');

  // ── FAQ 구조화데이터(JSON-LD) — AI 검색·구글 FAQ 리치결과 (등록된 행사만) ──
  const faqJsonLd = seo.faqs?.length ? {
    '@type': 'FAQPage',
    mainEntity: seo.faqs.map((f) => ({
      '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  } : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: ld({ '@context': 'https://schema.org', '@graph': [jsonLd, breadcrumb, ...(faqJsonLd ? [faqJsonLd] : [])] }) }}
      />
      <EventDetailClient event={event} />
    </>
  );
}
