export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function esc(str: string): string {
  return str.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c)
  );
}

export function formatKoreanNumber(n: number): string {
  return n.toLocaleString('ko-KR');
}

// 상단 메뉴 5개 (2026-12 개편). 기존 페이지(/education·/support·/contact 등)는 그대로 두고 푸터에서 연결.
// children은 Nav가 쓰지 않지만 NavItem 타입 호환을 위해 남겨 둔다.
export const NAV_MENU = [
  { label: '멤버십',    href: '/mateship', children: [
    { label: '혜택',      href: '/mateship#benefits' },
    { label: '제휴처',    href: '/mateship#partners' },
    { label: '가입하기',  href: '/mateship#join' },
  ]},
  { label: '행사',      href: '/events', children: [
    { label: '다가오는 행사',     href: '/events#upcoming' },
    { label: '지난 행사 아카이브', href: '/events#archive' },
  ]},
  { label: '강원 가이드',  href: '/travel', children: [
    { label: '여행·안전 가이드',  href: '/travel' },
    { label: '동물병원 찾기',     href: '/vets' },
    { label: '응급 가이드',       href: '/emergency' },
  ]},
  { label: '함께하기',  href: '/partners', children: [
    { label: '회원사 신청', href: '/partners' },
    { label: '기업 협찬',   href: '/partners?tab=sponsor' },
  ]},
  { label: '협회 소개',  href: '/about', children: [
    { label: '협회 소개',   href: '/about' },
    { label: '교육 프로그램', href: '/education' },
    { label: '문의하기',    href: '/contact' },
  ]},
];

/**
 * 관리자 입력 링크 정리 — 개발 주소(localhost)가 섞여 저장된 링크는 사이트 내부 경로로 바꾸고,
 * http(s)·내부 경로가 아닌 값(javascript: 등)은 '/' 로 대체한다.
 */
export function safeLink(link: string | null | undefined, fallback = '/'): string {
  const raw = (link || '').trim();
  if (!raw) return fallback;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  if (raw.startsWith('#')) return raw;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return fallback;
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(u.hostname)) {
      return `${u.pathname}${u.search}${u.hash}` || fallback;
    }
    return u.toString();
  } catch {
    return fallback;
  }
}

/** 관리자 입력 링크를 화면에 쓰기 전 검사 — http(s)·사이트 내부 경로(/…)·전화·메일만 허용.
 *  javascript: 같은 위험한 주소는 fallback으로 바꾼다 (2026-12-05 보안점검). */
export function safeHref(v: unknown, fallback = '/events'): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return fallback;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (/^(https?:|tel:|mailto:)/i.test(s)) return s;
  return fallback;
}

// 원본 사진(1~3MB)을 그대로 내려보내지 않고 Next 이미지 최적화로 줄여서 보낸다 (2026-12-06 속도 개선).
// 사이트 내부 경로와 Supabase Storage 이미지만 변환, 그 외(data:, 외부 링크)는 그대로.
const OPTIMIZABLE_REMOTE = 'https://hanvzguytjjmrwbhfoei.supabase.co/storage/';
export function optimizedSrc(src: string | null | undefined, width: 64 | 384 | 640 | 828 | 1080 | 1200 = 640): string {
  if (!src) return '';
  const local = src.startsWith('/') && !src.startsWith('//') && !src.startsWith('/_next/');
  if (!local && !src.startsWith(OPTIMIZABLE_REMOTE)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}
