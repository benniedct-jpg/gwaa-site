import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FRIENDS_ENABLED } from '@/lib/friends/shared';
import FriendsJoin from '@/components/friends/FriendsJoin';

export const metadata: Metadata = {
  title: '무료로 시작하기 | GWAA 강원도반려동물협회',
  description: '여행 유형과 가고 싶은 강원 코스, 우리 동네 병원을 저장해 두세요. 카카오로 무료로 가입할 수 있어요.',
  robots: { index: false },
};

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export default async function Page({ searchParams }: Props) {
  if (!FRIENDS_ENABLED) notFound();
  const q = await searchParams;
  return <FriendsJoin from={String(q.from ?? 'direct')} error={typeof q.error === 'string' ? q.error : ''} />;
}
