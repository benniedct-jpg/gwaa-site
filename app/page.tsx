import type { Metadata } from 'next';
import HomeHero from '@/components/sections/home/v2/HomeHero';
import NextEvent from '@/components/sections/home/v2/NextEvent';
import MembershipBlock from '@/components/sections/home/v2/MembershipBlock';
import TravelCourses from '@/components/sections/home/v2/TravelCourses';
import PartnersStrip from '@/components/sections/home/v2/PartnersStrip';
import PastAndTrust from '@/components/sections/home/v2/PastAndTrust';
import { pickFlagship } from '@/lib/eventStatus';
import { fetchStore } from '@/lib/db/serverFetch';
import type { EventCard, MateshipPartner } from '@/types';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: 'GWAA 강원도반려동물협회',
  description: '반려동물과 함께하는 강원도를 만드는 사단법인. 행사·반려 여행 코스·메이트쉽 멤버십. 2021년부터 누적 참가자 4만 명 이상.',
  openGraph: {
    title: 'GWAA 강원도반려동물협회',
    description: '반려동물과 함께하는 강원도를 만드는 사단법인. 행사·반려 여행 코스·메이트쉽 멤버십. 2021년부터 누적 참가자 4만 명 이상.',
    url: 'https://gwaa.or.kr/',
    siteName: 'GWAA 강원도반려동물협회',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export const revalidate = 60;

// 홈 6섹션 (2026-12 개편, 수현 승인 구조)
// ①한 문장+버튼 3개 ②다음 행사 ③멤버십 혜택+연회비 ④강원 반려 여행 코스 ⑤함께하는 곳 ⑥지난 행사+신뢰 정보
// 이전 홈 섹션 컴포넌트(components/sections/home/*.tsx)는 지우지 않고 홈에서만 뺐다.
export default async function HomePage() {
  const [events, partners] = await Promise.all([
    fetchStore<EventCard>('event_cards'),
    fetchStore<MateshipPartner>('mateship_partners'),
  ]);

  const next = pickFlagship(events);

  return (
    <>
      <HomeHero nextEventHref={next ? `/events/${next.id ?? next.order}` : '#next-event'} />
      <NextEvent event={next} />
      <MembershipBlock />
      <TravelCourses />
      <PartnersStrip partners={partners} />
      <PastAndTrust />
    </>
  );
}
