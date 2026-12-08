import crypto from 'crypto';

// 행사 소식 이메일(보조 채널) 공통 — 2026-12-08 코덱스 회의: 기본 채널은 카카오톡 채널, 이메일은 동의받은 구독자만.
// 동의 체크를 받기 시작한 시각. 이전에 모인 구독자는 동의 이력이 없어 광고성 발송 대상에서 뺀다.
export const CONSENT_SINCE = '2026-12-08T00:00:00+09:00';

const SECRET = process.env.ADMIN_SECRET || process.env.MEMBERSHIP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const normEmail = (v: unknown) => String(v ?? '').trim().toLowerCase();

/** 수신거부 링크용 서명 — 남의 주소를 임의로 지우지 못하게 */
export function unsubToken(email: string): string {
  if (!SECRET) throw new Error('서명 비밀키 미설정');
  return crypto.createHmac('sha256', SECRET).update(`unsub:${normEmail(email)}`).digest('base64url').slice(0, 32);
}

export function verifyUnsubToken(email: string, token: string): boolean {
  if (!SECRET || !token) return false;
  const a = Buffer.from(unsubToken(email));
  const b = Buffer.from(token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** 정보통신망법 제50조 — 광고성 정보는 21:00~08:00(한국시간) 전송 금지(별도 야간 동의 없으면) */
export function isQuietHoursKST(d = new Date()): boolean {
  const h = (d.getUTCHours() + 9) % 24;
  return h >= 21 || h < 8;
}
