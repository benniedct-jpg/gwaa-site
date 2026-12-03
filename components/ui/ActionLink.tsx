import Link from 'next/link';
import type { ReactNode } from 'react';

// 홈 개편(2026-12) 공용 버튼형 링크. 주 행동은 primary(틸) 하나만 쓰고 나머지는 보조로.
type Variant = 'primary' | 'secondary' | 'light' | 'ghost-light' | 'kakao' | 'text';

const base =
  'inline-flex items-center justify-center gap-2 font-bold whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal';
// 버튼형(텍스트 링크 제외) 공통 크기 — 같은 속성 유틸이 겹치면 순서가 보장되지 않아 분리
const pill = 'min-h-12 rounded-full px-6 text-body';

const variants: Record<Variant, string> = {
  primary: 'bg-teal-hover text-white hover:bg-teal-deep', // 흰 글자 대비 4.5:1 이상 확보(#12A79D는 2.9:1)
  secondary: 'border border-line bg-white text-ink hover:border-teal hover:text-teal-deep',
  light: 'bg-white text-ink hover:bg-teal-tint',
  'ghost-light': 'border border-white/60 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20',
  kakao: 'bg-kakao text-ink hover:brightness-95',
  text: 'min-h-11 text-sm text-teal-deep underline-offset-4 hover:underline',
};

export default function ActionLink({
  href,
  variant = 'primary',
  external,
  children,
  className = '',
}: {
  href: string;
  variant?: Variant;
  external?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const cls = `${base} ${variant === 'text' ? '' : pill} ${variants[variant]} ${className}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
