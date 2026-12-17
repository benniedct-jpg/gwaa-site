import Link from 'next/link';
import PageHero from '@/components/shared/PageHero';
import SeoTags from '@/components/ui/SeoTags';
import MateshipContent from '@/components/sections/mateship/MateshipContent';
import { fetchStore } from '@/lib/db/serverFetch';
import { MateshipPartner } from '@/types';
import { MATESHIP_FAQS } from '@/lib/mateship/faqs';

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: MATESHIP_FAQS.map((f) => ({
    '@type': 'Question', name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export const revalidate = 60;

export const metadata = {
  alternates: { canonical: '/mateship' },
  title: '메이트쉽 | GWAA 강원도반려동물협회',
  description: '강원도반려동물협회 메이트쉽 멤버십. 제휴처 회원가, 협회 행사 우선 안내, 휴대폰 QR 회원증을 이용해요.',
  openGraph: {
    title: '메이트쉽 | GWAA 강원도반려동물협회',
    description: '강원도반려동물협회 메이트쉽 멤버십. 제휴처 회원가, 협회 행사 우선 안내, 휴대폰 QR 회원증을 이용해요.',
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <PageHero
        eyebrow="GWAA MATESHIP"
        title="강원의 반려생활"
        titleAccent="같이 누려요"
        desc="제휴처 회원가와 협회 행사 우선 안내, 휴대폰 QR 회원증을 만나 보세요."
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
            메이트쉽 가입하기 →
          </Link>
          <Link
            href="/mateship#benefits"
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
            혜택 보기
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
