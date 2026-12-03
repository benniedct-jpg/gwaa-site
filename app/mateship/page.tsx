import Link from 'next/link';
import PageHero from '@/components/shared/PageHero';
import SeoTags from '@/components/ui/SeoTags';
import MateshipContent from '@/components/sections/mateship/MateshipContent';
import { fetchStore } from '@/lib/db/serverFetch';
import { MateshipPartner } from '@/types';

export const revalidate = 60;

export const metadata = {
  title: '메이트쉽 | GWAA 강원도반려동물협회',
  description: '강원도반려동물협회 메이트쉽 멤버십. 세인트존스·인터불고 호텔, 휘닉스파크, 나투어리베 사료를 회원가로 이용하고 협회 행사에 먼저 참여해요.',
  openGraph: {
    title: '메이트쉽 | GWAA 강원도반려동물협회',
    description: '강원도반려동물협회 메이트쉽 멤버십. 세인트존스·인터불고 호텔, 휘닉스파크, 나투어리베 사료를 회원가로 이용하고 협회 행사에 먼저 참여해요.',
    url: 'https://gwaa.or.kr/mateship',
    siteName: 'GWAA 강원도반려동물협회',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export default async function MateshipPage() {
  const partners = await fetchStore<MateshipPartner>('mateship_partners');
  return (
    <>
      <PageHero
        eyebrow="GWAA MATESHIP"
        title="강원 반려생활, 혼자 말고"
        titleAccent="우리랑 같이"
        desc="세인트존스·인터불고 호텔, 휘닉스파크, 나투어리베 사료를 회원가로. 협회 행사는 먼저 만나요."
      >
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link
            href="/membership/join"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '13px 28px', borderRadius: 9999,
              background: '#12A79D', color: '#fff',
              fontSize: 14, fontWeight: 700, letterSpacing: '0.04em',
              textDecoration: 'none',
              boxShadow: '0 4px 20px rgba(18,167,157,0.35)',
            }}
          >
            지금 가입하기 →
          </Link>
          <Link
            href="/mateship#calculator"
            style={{
              display: 'inline-flex', alignItems: 'center',
              padding: '13px 28px', borderRadius: 9999,
              background: 'transparent',
              border: '1.5px solid #d1d5db',
              color: '#374151',
              fontSize: 14, fontWeight: 600, letterSpacing: '0.04em',
              textDecoration: 'none',
            }}
          >
            내 절약액 계산하기
          </Link>
        </div>
      </PageHero>
      <MateshipContent initialData={partners} />
      <section style={{ padding: '40px 60px', borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <SeoTags page="mateship" />
      </section>
    </>
  );
}
