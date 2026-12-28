import type { Metadata } from 'next';
import { getArchiveEvent, parseId } from '@/lib/events/serverLookup';
import type { ArchiveEvent } from '@/types';

// 지난 행사 기록 상세 — 검색용 메타데이터(행사별 제목·대표 주소)와 구조화 데이터(Event·Breadcrumb)
export const revalidate = 60;

const SITE = 'https://gwaa.or.kr';
const GWAA = { '@type': 'Organization', name: '사단법인 강원도반려동물협회 (GWAA)', url: SITE };

async function getArchive(raw: string): Promise<ArchiveEvent | null> {
  const parsed = parseId(raw);
  if (!parsed) return null;
  try { return await getArchiveEvent(parsed.id); } catch { return null; }
}

// 제목에 연도가 이미 들어 있으면 그대로, 없으면 연도를 앞에 붙인다
function fullTitle(e: ArchiveEvent) {
  const t = (e.title || '').trim();
  return /^20\d{2}\s/.test(t) || !e.year ? t : `${e.year} ${t}`;
}

// '2025. 10. 4.(토) …' / '2025. 8. 9.(토) ~ 8. 24.(일)' 처럼 날짜가 확정된 기록만 ISO 날짜로 바꾼다
function parseDates(text: string): { start?: string; end?: string } {
  const m = text.match(/(20\d{2})\.\s*(\d{1,2})\.\s*(\d{1,2})\./);
  if (!m) return {};
  const pad = (n: string) => n.padStart(2, '0');
  const start = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  const rest = text.slice((m.index ?? 0) + m[0].length);
  const e = rest.match(/~\s*(?:(20\d{2})\.\s*)?(\d{1,2})\.\s*(\d{1,2})\./);
  // 종료일: 범위 표기를 읽었으면 그 날짜, 범위 표기가 없거나 시각 범위(10:00 ~ 17:00)뿐이면 하루 행사(시작=종료). 범위인데 못 읽으면 비운다
  const end = e ? `${e[1] ?? m[1]}-${pad(e[2])}-${pad(e[3])}` : rest.replace(/~\s*\d{1,2}:\d{2}/, '').includes('~') ? undefined : start;
  return { start, end };
}

function clip(s: string, n: number) {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = await getArchive(id);
  if (!e) return { title: '행사를 찾을 수 없어요 | GWAA 강원도반려동물협회', robots: { index: false, follow: true } };
  const title = `${fullTitle(e)} | GWAA 강원도반려동물협회`;
  const description = clip(e.desc || `${fullTitle(e)} — ${e.place || e.loc}`, 150);
  return {
    title,
    description,
    alternates: { canonical: `/events/archive/${id}` },
    openGraph: { title, description, url: `${SITE}/events/archive/${id}`, type: 'article', locale: 'ko_KR' },
  };
}

export default async function ArchiveLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const e = await getArchive(id);
  const url = `${SITE}/events/archive/${id}`;

  const graph: object[] = [];
  if (e) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '홈', item: SITE },
        { '@type': 'ListItem', position: 2, name: '행사', item: `${SITE}/events` },
        { '@type': 'ListItem', position: 3, name: fullTitle(e), item: url },
      ],
    });
    const { start, end } = parseDates(e.date || '');
    if (start) {
      const hosts = (e.organizer || '')
        .split(/[,·]/)
        .map((s) => s.trim())
        .filter((s) => s && !s.includes('강원도반려동물협회'))
        .map((name) => ({ '@type': 'Organization', name }));
      graph.push({
        '@type': 'Event',
        name: fullTitle(e),
        url,
        startDate: start,
        ...(end ? { endDate: end } : {}),
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: { '@type': 'Place', name: e.place || e.loc, address: { '@type': 'PostalAddress', addressRegion: e.loc, addressCountry: 'KR' } },
        organizer: hosts.length ? [...hosts, GWAA] : GWAA,
        ...(e.desc ? { description: clip(e.desc, 300) } : {}),
      });
    }
  }

  return (
    <>
      {graph.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') }}
        />
      )}
      {children}
    </>
  );
}
