import crypto from 'crypto';

// 회원증 토큰 서명 비밀키 (서버 전용, 외부 노출 안 됨)
// 환경변수가 없으면 undefined → sign 호출 시 throw, readToken은 항상 null(fail-closed)
const SECRET: string | undefined =
  process.env.MEMBERSHIP_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  undefined;

function sign(payload: object): string {
  if (!SECRET) throw new Error('MEMBERSHIP_SECRET 환경변수가 설정되지 않았습니다.');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
  return `${p}.${sig}`;
}

function verify(token: string): Record<string, unknown> | null {
  if (!SECRET) return null; // fail-closed
  const parts = (token || '').split('.');
  if (parts.length !== 2) return null;
  const [p, sig] = parts;
  const expect = crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(p, 'base64url').toString()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const now = () => Math.floor(Date.now() / 1000);

/** 제휴처 스캔용 동적 QR 토큰 (기본 60초 — 캡처·공유 시 금방 만료) */
export function signQrToken(memberId: number, ttlSec = 60): string {
  return sign({ m: memberId, t: 'q', e: now() + ttlSec });
}

/** 로그인 세션 토큰 (기본 30일) */
export function signSession(memberId: number, ttlSec = 60 * 60 * 24 * 30): string {
  return sign({ m: memberId, t: 's', e: now() + ttlSec });
}

/** 토큰 검증 — 지정 타입(q=QR, s=세션)만 인정 */
export function readToken(
  token: string,
  type: 'q' | 's',
): { memberId: number; expired: boolean } | null {
  const d = verify(token);
  if (!d || d.t !== type || typeof d.m !== 'number') return null;
  return { memberId: d.m as number, expired: now() > (d.e as number) };
}

// ── 무료 회원(프렌즈) ── 타입 값이 달라 메이트쉽 세션·QR로는 절대 통과하지 않는다.

/** 무료 회원 세션 (기본 90일) */
export function signFriendSession(friendId: number, ttlSec = 60 * 60 * 24 * 90): string {
  return sign({ f: friendId, t: 'f', e: now() + ttlSec });
}

export function readFriendSession(token: string): number | null {
  const d = verify(token);
  if (!d || d.t !== 'f' || typeof d.f !== 'number' || now() > (d.e as number)) return null;
  return d.f;
}

/** 카카오 인증 왕복 동안만 쓰는 값 (10분) */
export function signFriendPending(data: object): string {
  return sign({ d: data, t: 'fp', e: now() + 600 });
}

export function readFriendPending<T>(token: string): T | null {
  const d = verify(token);
  if (!d || d.t !== 'fp' || now() > (d.e as number)) return null;
  return d.d as T;
}
