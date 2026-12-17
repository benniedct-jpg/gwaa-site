import JoinClient from './JoinClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  alternates: { canonical: '/membership/join' },
  title: 'GWAA 메이트쉽 가입 · 연회비 | 강원도반려동물협회',
  description: '강원도반려동물협회 메이트쉽 멤버십. 제휴처 회원가, 협회 행사 우선 안내, 휴대폰 QR 회원증을 이용해요. 연회비 120,000원.',
};

export default function MembershipJoinPage() {
  return <JoinClient />;
}
