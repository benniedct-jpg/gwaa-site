import type { Metadata } from 'next';
import UnsubscribeClient from './UnsubscribeClient';

export const metadata: Metadata = {
  title: '문자 수신거부 | GWAA 강원도반려동물협회',
  description: 'GWAA 행사 소식 문자 수신을 중단합니다.',
  robots: { index: false, follow: false },
};

export default function UnsubscribePage() {
  return <UnsubscribeClient />;
}
