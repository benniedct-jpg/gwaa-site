import { DEFAULTS } from '@/lib/db/defaults';
import { STORES } from '@/lib/db/stores';
import { HISTORY, type HistoryKind } from '@/lib/history';
import { optimizedSrc } from '@/lib/utils';

type ArchiveItem = {
  order: number;
  feat: boolean;
  year: number;
  title: string;
  loc: string;
  ppl: string;
  date: string;
  imageData: string;
};

type EventItem = {
  order: number;
  imageData: string;
  title: string;
  date: string;
  loc: string;
  status: string;
  startDate: string;
  endDate: string;
};

const ARCHIVE_ITEMS = (DEFAULTS[STORES.ARCHIVE] as ArchiveItem[]).map((a) => ({ ...a, _src: 'archive' as const }));
const EVENT_ITEMS = DEFAULTS[STORES.EVENT] as EventItem[];

// 2026 ended EVENT items not already in ARCHIVE
const archiveTitles = new Set(ARCHIVE_ITEMS.map((a) => a.title.trim()));
const event2026: (ArchiveItem & { _src: 'event' })[] = EVENT_ITEMS.filter((e) => {
  if (!e.endDate) return false;
  const yr = parseInt(e.endDate.slice(0, 4));
  return yr === 2026 && e.endDate <= '2026-12-04' && !archiveTitles.has(e.title.trim());
}).map((e) => ({
  order: e.order,
  feat: false,
  year: 2026,
  title: e.title,
  loc: e.loc,
  ppl: '',
  date: e.date,
  imageData: e.imageData,
  _src: 'event' as const,
}));

// All photo items combined, grouped by year
const allPhotoItems = [...ARCHIVE_ITEMS, ...event2026];
const photoByYear = new Map<number, typeof allPhotoItems>();
for (const item of allPhotoItems) {
  const arr = photoByYear.get(item.year) ?? [];
  arr.push(item);
  photoByYear.set(item.year, arr);
}
// Sort: feat first, then ascending order
for (const [y, items] of photoByYear) {
  photoByYear.set(y, items.sort((a, b) => (b.feat ? 1 : 0) - (a.feat ? 1 : 0) || a.order - b.order));
}

// All years from both ARCHIVE and history.ts
const allYears = Array.from(
  new Set([...Array.from(photoByYear.keys()), ...HISTORY.map((g) => g.year)])
).sort((a, b) => b - a);

// 같은 행사인지 판별: 「」 안 이름 + 기수(1기·2기), 없으면 연도·공백 뺀 제목.
// (장부 제목과 사진 카드 제목이 조금씩 달라서 — 예: '가평군 … 「멍춘선 1939」' vs '가평 반려가족 … 「멍춘선 1939」')
const sameKey = (t: string) => {
  const name = t.match(/「([^」]+)」/)?.[1];
  const gen = (t.match(/\d기/g) ?? []).join('');
  return name ? `${name}${gen}`.replace(/\s/g, '') : t.replace(/20\d{2}|\s/g, '');
};
const isShownAsPhoto = (title: string, photos: { title: string }[]) => {
  const k = sameKey(title);
  return photos.some((p) => {
    const pk = sameKey(p.title);
    return pk === k || pk.includes(k) || k.includes(pk);
  });
};

const KIND_COLOR: Record<HistoryKind, string> = {
  축제: '#12A79D',
  교육: '#2563eb',
  공익: '#EF7726',
  협약: '#374151',
};

export default function HistoryFeed() {
  return (
    <section
      id="history"
      className="scroll-mt-20 border-b border-line bg-white px-5 py-16 md:px-10 md:py-24 lg:px-15"
    >
      <div className="mx-auto w-full max-w-[960px]">
        <p className="mb-2 text-sm font-bold text-teal-deep">협회 연혁</p>
        <h2 className="font-heading text-section font-extrabold leading-tight tracking-[-0.03em] text-balance text-ink">
          2021년부터 걸어온 기록
        </h2>
        <p className="mt-3 text-base text-ink-soft">누적 참가자 4만명+</p>

        <div className="mt-10 space-y-14">
          {allYears.map((year) => {
            const photos = photoByYear.get(year) ?? [];
            const historyGroup = HISTORY.find((g) => g.year === year);
            // 사진 카드에 없는 기록만 아래 칩으로 (협약·공익·교육 중 사진 카드와 겹치는 건 뺌)
            const nonFestItems = photos.length > 0
              ? (historyGroup?.items.filter((it) => it.kind !== '축제' && !isShownAsPhoto(it.title, photos)) ?? [])
              : [];

            return (
              <div key={year}>
                {/* Year heading */}
                <div className="mb-5 flex items-center gap-3 border-b border-line pb-3">
                  <span className="font-heading text-5xl font-black leading-none text-ink">{year}</span>
                  <span className="rounded-full bg-teal-tint px-3 py-1 text-xs font-bold text-teal-deep">
                    {photos.length > 0 ? photos.length + nonFestItems.length : (historyGroup?.items.length ?? 0)}건
                  </span>
                </div>

                {/* Photo card grid */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {photos.map((item, i) => {
                      const isFeatured = item.feat && i === 0;
                      return (
                        <div
                          key={`${item.year}-${item.order}-${item.title.slice(0, 10)}`}
                          className={`group relative overflow-hidden rounded-xl bg-surface ${isFeatured ? 'col-span-2 sm:col-span-2' : ''}`}
                        >
                          <div className="relative aspect-[4/3]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={optimizedSrc(item.imageData, 640)}
                              alt={item.title}
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                            {/* Participant badge */}
                            {/* 행사별 참가 인원은 근거 확인 전까지 표시하지 않음 */}

                            {/* Title overlay */}
                            <div className="absolute bottom-0 left-0 right-0 p-3">
                              <p className="line-clamp-2 break-keep text-xs font-semibold leading-snug text-white">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[10px] text-white/70">{item.loc}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Text-only items for years somehow missing photos (fallback) */}
                {photos.length === 0 && historyGroup && (
                  <ul className="space-y-2.5">
                    {historyGroup.items.map((it) => (
                      <li key={it.date + it.title} className="flex items-baseline gap-3">
                        <span className="w-24 shrink-0 text-sm tabular-nums text-muted">{it.date}</span>
                        <span className="flex-1 break-keep text-sm text-ink">{it.title}</span>
                        <span
                          className="ml-1 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ background: KIND_COLOR[it.kind] }}
                        >
                          {it.kind}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Non-festival supplements: 협약·공익·교육 chips */}
                {nonFestItems.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {nonFestItems.map((it) => (
                      <span
                        key={it.date + it.title}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink-soft"
                      >
                        <span
                          className="size-1.5 shrink-0 rounded-full"
                          style={{ background: KIND_COLOR[it.kind] }}
                        />
                        <span className="font-bold text-muted">{it.date}</span>
                        {it.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
