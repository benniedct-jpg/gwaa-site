import type { Metadata } from 'next';

// 후원 안내 — 화면은 클라이언트 컴포넌트라 대표 주소만 여기서 지정한다
export const metadata: Metadata = {
  alternates: { canonical: '/support' },
};

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
