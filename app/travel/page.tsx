import PageHero from '@/components/shared/PageHero';
import SeoTags from '@/components/ui/SeoTags';
import TravelContent from '@/components/sections/travel/TravelContent';

export const revalidate = 60;

export const metadata = {
  alternates: { canonical: '/travel' },
  title: '강원 반려 가이드 | GWAA 강원도반려동물협회',
  description: '강원 반려 여행 코스부터 야간 응급 거점까지. 행사 현장 근처 여행 코스, 24시간 동물병원 빠른 연결.',
  openGraph: {
    title: '강원 반려 가이드 | GWAA 강원도반려동물협회',
    description: '강원 반려 여행 코스부터 야간 응급 거점까지. 행사 현장 근처 여행 코스, 24시간 동물병원 빠른 연결.',
    url: 'https://gwaa.or.kr/travel',
    siteName: 'GWAA 강원도반려동물협회',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export default function TravelPage() {
  return (
    <>
      <PageHero
        eyebrow="GANGWON PET GUIDE"
        title="강원 반려"
        titleAccent="가이드"
        desc="다가오는 행사 근처 코스부터 야간 응급 거점까지 — 강원 반려 여행에 필요한 모든 것."
      />
      <TravelContent />
      <section style={{ padding: '40px 60px', borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <SeoTags page="travel" />
      </section>
    </>
  );
}
