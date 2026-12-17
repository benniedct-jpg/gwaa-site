import type { MetadataRoute } from 'next';
import { fetchStore } from '@/lib/db/serverFetch';
import { ArchiveEvent, EventCard } from '@/types';

const SITE = 'https://gwaa.or.kr';

export const revalidate = 3600;

// 홈 + 정적 페이지 + 모든 행사 상세(자동 포함: 새 행사 올리면 반영)
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = ['', '/about', '/record', '/education', '/events', '/travel', '/mateship', '/partners', '/tips', '/play', '/contact', '/support', '/membership/join', '/vets', '/emergency'];
  // lastModified는 수정일 근거가 있을 때만 쓴다(매번 '지금'으로 찍으면 검색엔진이 값을 믿지 않는다)
  const base: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${SITE}${p}`,
    changeFrequency: 'weekly', priority: p === '' ? 1 : 0.7,
  }));

  let events: EventCard[] = [];
  try { events = await fetchStore<EventCard>('event_cards'); } catch { events = []; }
  const eventUrls: MetadataRoute.Sitemap = events
    .filter((e) => e && e.id != null)
    .map((e) => ({ url: `${SITE}/events/${e.id}`, changeFrequency: 'daily', priority: 0.9 }));

  // 지난 행사 기록 상세
  let archive: ArchiveEvent[] = [];
  try { archive = await fetchStore<ArchiveEvent>('archive_events'); } catch { archive = []; }
  const archiveUrls: MetadataRoute.Sitemap = archive
    .filter((e) => e && e.id != null)
    .map((e) => ({ url: `${SITE}/events/archive/${e.id}`, changeFrequency: 'monthly', priority: 0.6 }));

  return [...base, ...eventUrls, ...archiveUrls];
}
