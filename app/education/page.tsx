import PageHero from '@/components/shared/PageHero';
import SeoTags from '@/components/ui/SeoTags';
import EducationContent from '@/components/sections/education/EducationContent';

export const metadata = {
  alternates: { canonical: '/education' },
  title: '교육 프로그램 | GWAA 강원도반려동물협회',
  description: '강원도반려동물협회 교육 — 협회 소속 훈련사의 어질리티 클럽(메이트쉽 회원가), 원주시와 함께하는 무료 산책·펫티켓 교육 햅삐 산책크루, 오비디언스·행동지도사 자격 준비 과정 사전 신청(정원이 차면 개강).',
  openGraph: {
    title: '교육 프로그램 | GWAA 강원도반려동물협회',
    description: '강원도반려동물협회 교육 — 협회 소속 훈련사의 어질리티 클럽(메이트쉽 회원가), 원주시와 함께하는 무료 산책·펫티켓 교육 햅삐 산책크루, 오비디언스·행동지도사 자격 준비 과정 사전 신청(정원이 차면 개강).',
    url: 'https://gwaa.or.kr/education',
    siteName: 'GWAA 강원도반려동물협회',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export default function EducationPage() {
  return (
    <>
      <PageHero
        eyebrow="EDUCATION · 반려견과 함께 성장"
        title="반려견과 더 가까워지는"
        titleAccent="시간"
        desc="협회 소속 훈련사와 함께하는 어질리티 클럽부터 원주시와 운영하는 무료 산책교육까지, 반려견과 보호자에게 맞는 교육을 안내해요."
      />
      <EducationContent />
      <section style={{ padding: '40px 60px', borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <SeoTags page="education" />
      </section>
    </>
  );
}
