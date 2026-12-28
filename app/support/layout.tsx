import type { Metadata } from 'next';

// 후원 안내 — 화면은 클라이언트 컴포넌트라 제목·설명·대표 주소를 여기서 지정한다 (문구: 코덱스)
const title = '후원 안내와 메이트쉽 가입 | GWAA 강원도반려동물협회';
const description = '강원도반려동물협회 메이트쉽에 가입하거나 협회 행사를 살펴볼 수 있어요. 현재 온라인 후원과 회비 결제는 이용할 수 없으며 재개 일정은 아직 정해지지 않았어요.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/support' },
  openGraph: { title, description, url: 'https://gwaa.or.kr/support', type: 'website', locale: 'ko_KR' },
};

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
