import EventsContent from '@/components/sections/events/EventsContent';
import { fetchStore } from '@/lib/db/serverFetch';
import { EventCard, ArchiveEvent } from '@/types';

export const revalidate = 60;

export const metadata = {
  alternates: { canonical: '/events' },
  title: '행사 | GWAA 강원도반려동물협회',
  description: '2021년부터 해마다 이어온 강원도반려동물협회 행사. 원주·강릉·고성·삼척·인제와 가평·청주의 축제·교육·여름 시즌·공익 활동 기록과 다음 행사 소식.',
  openGraph: {
    title: '행사 | GWAA 강원도반려동물협회',
    description: '2021년부터 해마다 이어온 강원도반려동물협회 행사. 원주·강릉·고성·삼척·인제와 가평·청주의 축제·교육·여름 시즌·공익 활동 기록과 다음 행사 소식.',
    url: 'https://gwaa.or.kr/events',
    siteName: 'GWAA 강원도반려동물협회',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export default async function EventsPage() {
  const [events, archives] = await Promise.all([
    fetchStore<EventCard>('event_cards'),
    fetchStore<ArchiveEvent>('archive_events'),
  ]);

  // 첫 화면(제목·사진·숫자)은 EventsContent 안에 — 해시태그 블록은 제거(검색 노출은 메타로)
  return <EventsContent initialEvents={events} initialArchives={archives} />;
}
