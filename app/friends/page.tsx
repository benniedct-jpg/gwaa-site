import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FRIENDS_ENABLED } from '@/lib/friends/shared';
import FriendsHome from '@/components/friends/FriendsHome';

export const metadata: Metadata = {
  title: '내 기록 | GWAA 강원도반려동물협회',
  robots: { index: false },
};

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export default async function Page({ searchParams }: Props) {
  if (!FRIENDS_ENABLED) notFound();
  const q = await searchParams;
  return <FriendsHome welcome={q.welcome === '1'} justLoggedIn={q.welcome === '1' || q.login === '1'} />;
}
