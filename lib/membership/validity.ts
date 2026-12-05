// 회원 자격 판정 — status만 보지 않고 유효기간(expires_at)까지 확인한다.
// (2026-12-05 보안점검: 만료일을 어디서도 확인하지 않아 한 달 결제 후 해지해도 회원증이 계속 유효하던 문제)
export const todayKst = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

export function isMemberExpired(m: Record<string, unknown> | null | undefined): boolean {
  const exp = m?.expires_at ? String(m.expires_at).slice(0, 10) : '';
  return !!exp && exp < todayKst();
}

/** 제휴처에서 회원가를 받을 수 있는 상태인가 (활성 + 만료 전) */
export function isMemberValid(m: Record<string, unknown> | null | undefined): boolean {
  return !!m && m.status === 'active' && !isMemberExpired(m);
}
