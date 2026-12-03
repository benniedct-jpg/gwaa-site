import Image from 'next/image';
import Link from 'next/link';
import { Route } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';
import { COURSES, HOME_COURSES } from '@/lib/travelCourses';

// ④ 강원 반려 여행 코스 — 외지 반려인이 일정을 상상할 수 있게 코스 3개를 사진 카드로.
export default function TravelCourses() {
  const items = HOME_COURSES.flatMap((h) => {
    const c = COURSES.find((x) => x.id === h.id);
    return c ? [{ ...c, photo: h.photo, alt: h.alt }] : [];
  });

  return (
    <Section id="travel" tone="surface">
      <SectionHeader
        eyebrow="강원 반려 여행"
        title="반려동물과 떠나는 강원 코스"
        desc="동반 조건을 확인한 장소들로 짰어요. 당일치기부터 2박3일까지 골라 보세요."
        action={<ActionLink href="/travel" variant="text">코스·장소 전체 보기 →</ActionLink>}
      />
      {/* 모바일: 가로로 넘겨 보는 카드(세로 길이 절약), md 이상: 3열 */}
      <p className="mb-3 text-sm text-muted md:hidden">옆으로 넘겨 코스 3개를 볼 수 있어요.</p>
      <ul aria-label="강원 반려 여행 추천 코스" className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        {items.map((c) => (
          <li key={c.id} className="w-[82%] shrink-0 snap-start md:w-auto">
            <Link href="/travel" className="group block h-full overflow-hidden rounded-xl border border-line bg-white transition-shadow duration-200 hover:shadow-lg">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={c.photo}
                  alt={c.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 82vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
                <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-ink">{c.duration}</span>
              </div>
              <div className="p-5">
                <h3 className="font-heading text-card font-extrabold tracking-[-0.02em] text-ink group-hover:text-teal-deep">{c.title}</h3>
                <p className="mt-1 text-body text-ink-soft">{c.subtitle}</p>
                <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
                  <Route className="size-4" aria-hidden />
                  {c.theme} · {c.distance}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
