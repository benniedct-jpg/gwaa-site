import type { ReactNode } from 'react';

// 홈 개편(2026-12) 공용 섹션 래퍼 — 간격·폭·배경을 토큰 하나로 통일한다.
// tone: white(기본) / surface(연회색) 두 가지만 교대로 써서 띠가 난잡해지지 않게.
export function Section({
  id,
  tone = 'white',
  children,
  className = '',
}: {
  id?: string;
  tone?: 'white' | 'surface';
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-20 px-5 py-16 md:px-10 md:py-24 lg:px-15 ${tone === 'surface' ? 'bg-surface' : 'bg-white'} ${className}`}
    >
      <div className="mx-auto w-full max-w-(--content-max)">{children}</div>
    </section>
  );
}

// 섹션 머리말: 작은 라벨 → 제목 → 한 줄 설명. 오른쪽에 보조 링크(action) 선택.
export function SectionHeader({
  eyebrow,
  title,
  desc,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  desc?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-sm font-bold text-teal-deep">{eyebrow}</p>}
        <h2 className="font-heading text-section leading-tight font-extrabold tracking-[-0.03em] text-balance text-ink">
          {title}
        </h2>
        {desc && <p className="mt-3 text-base leading-relaxed text-pretty text-ink-soft">{desc}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
