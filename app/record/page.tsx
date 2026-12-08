import Link from 'next/link';
import PageHero from '@/components/shared/PageHero';
import { fetchStore } from '@/lib/db/serverFetch';
import type { ArchiveEvent } from '@/types';

// 협력 실적 — 지자체·기관·후원사가 한 장에서 협회 실적을 확인하는 페이지 (2026-12-08 디벨롭 회의 P1)
// 데이터는 관리자 '아카이브'(archive_events)를 그대로 쓴다. 참가 규모(ppl)를 채우면 바로 반영된다.
export const revalidate = 3600;

const TITLE = '협력 실적 | GWAA 강원도반려동물협회';
const DESC = '2021년부터 지자체·기관과 함께 운영한 반려동물 문화행사·교육 사업 실적을 연도별로 정리했어요.';

export const metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: 'https://gwaa.or.kr/record' },
  openGraph: { title: TITLE, description: DESC, url: 'https://gwaa.or.kr/record', siteName: 'GWAA 강원도반려동물협회', images: [{ url: '/og-image.png', width: 1200, height: 630 }], locale: 'ko_KR', type: 'website' },
};

const SELF = '강원도반려동물협회';
// 공공 협력처로 보지 않는 민간 파트너
const PRIVATE = new Set(['웰니스고성', '웰니스 고성', '썬베드 카페']);

export default async function RecordPage() {
  let rows: ArchiveEvent[] = [];
  try { rows = await fetchStore<ArchiveEvent>('archive_events'); } catch { rows = []; }
  rows = rows.filter((r) => r && r.title).sort((a, b) => (b.year - a.year) || ((a.order ?? 0) - (b.order ?? 0)));

  const partners = Array.from(new Set(
    rows.flatMap((r) => String(r.organizer ?? '').split(/,\s*/))
      .map((v) => v.trim())
      .filter((v) => v && v !== SELF && !PRIVATE.has(v)),
  ));
  const years = Array.from(new Set(rows.map((r) => r.year))).sort((a, b) => b - a);
  const firstYear = years.length ? years[years.length - 1] : 2021;

  return (
    <>
      <PageHero eyebrow="TRACK RECORD" title="함께 만든" titleAccent="실적" desc={DESC} />

      <section className="border-b border-line bg-white px-5 py-12 md:px-10 md:py-16 lg:px-15">
        <div className="mx-auto w-full max-w-(--content-max)">
          <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { k: '누적 참가자', v: '4만명+' },
              { k: '운영 사업', v: `${rows.length}건` },
              { k: '함께한 지자체·기관', v: `${partners.length}곳` },
              { k: '활동 기간', v: `${firstYear}년~` },
            ].map((s) => (
              <div key={s.k} className="rounded-xl border border-line bg-surface p-5">
                <dt className="text-sm font-semibold text-ink-soft">{s.k}</dt>
                <dd className="mt-1 font-heading text-[28px] font-extrabold tracking-[-0.02em] text-ink">{s.v}</dd>
              </div>
            ))}
          </dl>
          {partners.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-sm font-bold text-teal-deep">함께한 지자체·기관</p>
              <ul className="flex flex-wrap gap-2">
                {partners.map((p) => (
                  <li key={p} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink">{p}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="bg-surface px-5 py-12 md:px-10 md:py-16 lg:px-15">
        <div className="mx-auto flex w-full max-w-(--content-max) flex-col gap-10">
          {years.map((y) => (
            <div key={y}>
              <h2 className="mb-4 font-heading text-section font-extrabold tracking-[-0.03em] text-ink">{y}</h2>
              <div className="overflow-x-auto rounded-xl border border-line bg-white">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-surface text-ink-soft">
                    <tr>
                      <th className="px-4 py-3 font-semibold">사업</th>
                      <th className="px-4 py-3 font-semibold">지역</th>
                      <th className="px-4 py-3 font-semibold">발주·협력</th>
                      <th className="px-4 py-3 text-right font-semibold">참가 규모</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.filter((r) => r.year === y).map((r) => (
                      <tr key={r.id ?? r.title} className="border-t border-line">
                        <td className="px-4 py-3 font-semibold break-keep text-ink">
                          {r.id != null ? <Link href={`/events/archive/${r.id}`} className="hover:text-teal-deep hover:underline">{r.title}</Link> : r.title}
                        </td>
                        <td className="px-4 py-3 text-ink-soft">{r.loc || '-'}</td>
                        <td className="px-4 py-3 break-keep text-ink-soft">{r.organizer || '-'}</td>
                        <td className="px-4 py-3 text-right text-ink">{r.ppl ? `${r.ppl}명` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          <p className="text-xs leading-relaxed text-ink-soft">참가 규모는 협회 집계 기준이에요. 집계가 없는 사업은 &lsquo;-&rsquo;로 표시했어요.</p>
          <div className="flex flex-col gap-4 rounded-2xl bg-white p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div>
              <p className="font-heading text-card font-extrabold text-ink">사업 협력을 제안하고 싶으신가요?</p>
              <p className="mt-1 text-base text-ink-soft">행사 기획·운영, 반려견 교육 사업을 함께 설계해요.</p>
            </div>
            <Link href="/contact" className="inline-flex min-h-12 items-center justify-center rounded-full bg-teal-hover px-6 text-base font-bold text-white hover:bg-teal-deep">협력 문의하기</Link>
          </div>
        </div>
      </section>
    </>
  );
}
