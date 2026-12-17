import type { Metadata } from 'next';
import PartnersTabs from './PartnersTabs';

export const metadata: Metadata = {
  alternates: { canonical: '/partners' },
  title: '함께하기 — 회원사 신청 · 기업 협찬 | GWAA 강원도반려동물협회',
  description: '반려동물을 반기는 가게는 메이트쉽 회원사로, 반려 행사를 함께 만들 기업은 협찬으로. 강원도반려동물협회와 함께하는 방법을 안내해요.',
  openGraph: {
    title: '함께하기 — 회원사 신청 · 기업 협찬 | GWAA 강원도반려동물협회',
    description: '반려동물을 반기는 가게는 메이트쉽 회원사로, 반려 행사를 함께 만들 기업은 협찬으로 함께해요.',
    url: 'https://gwaa.or.kr/partners',
    siteName: 'GWAA 강원도반려동물협회',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    locale: 'ko_KR',
    type: 'website',
  },
};

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { tab } = await searchParams;
  return <PartnersTabs initialTab={tab === 'sponsor' ? 'sponsor' : 'member'} />;
}
