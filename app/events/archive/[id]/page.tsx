import { notFound, permanentRedirect } from 'next/navigation';
import { getArchiveEvent, parseId } from '@/lib/events/serverLookup';
import ArchiveDetailClient from './ArchiveDetailClient';

// 지난 행사 기록 상세 — 본문을 서버에서 그린다(검색엔진·AI가 첫 HTML에서 읽는다)
export const revalidate = 60;

export default async function ArchiveDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const parsed = parseId(raw);
  if (!parsed) notFound();
  if (!parsed.canonical) permanentRedirect(`/events/archive/${parsed.id}`);
  const event = await getArchiveEvent(parsed.id);
  if (!event) notFound();
  return <ArchiveDetailClient id={parsed.id} event={event} />;
}
