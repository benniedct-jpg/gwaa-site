import type { Metadata } from 'next';
import LoginClient from './LoginClient';

// 회원 로그인 화면 — 검색 결과에는 가입 안내(/membership/join)와 혜택 안내(/mateship)만 나오게 한다
export const metadata: Metadata = {
  title: '메이트쉽 회원 로그인 | GWAA 강원도반려동물협회',
  robots: { index: false, follow: true },
};

export default function MembershipLoginPage() {
  return <LoginClient />;
}
