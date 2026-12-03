// 문자 발송 — 뿌리오(ppurio.com) 공식 발송 API (message.ppurio.com /v1)
// 사전 조건: 기업회원 + 발신번호 등록 + 연동 신청(인증키 발급) + 발송 서버 IP 등록
// 환경변수: PPURIO_ACCOUNT(계정) · PPURIO_API_KEY(연동 인증키) · PPURIO_SENDER(등록 발신번호)

const BASE = 'https://message.ppurio.com';

export type SmsRecipient = { phone: string; name?: string };
export type SmsResult = { ok: boolean; sent: number; failed: number; errors: string[]; msg_type: 'SMS' | 'LMS' };

// EUC-KR 기준 바이트(한글 2, 그 외 1) — SMS/LMS 판정용
export const smsBytes = (s: string) => [...s].reduce((n, ch) => n + (ch.charCodeAt(0) > 127 ? 2 : 1), 0);

export function smsConfigured() {
  return !!(process.env.PPURIO_ACCOUNT && process.env.PPURIO_API_KEY && process.env.PPURIO_SENDER);
}

// 토큰 캐시 (유효 24시간 — 23시간만 신뢰)
let cachedToken: { token: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now()) return cachedToken.token;
  const basic = Buffer.from(`${process.env.PPURIO_ACCOUNT}:${process.env.PPURIO_API_KEY}`).toString('base64');
  const res = await fetch(`${BASE}/v1/token`, { method: 'POST', headers: { Authorization: `Basic ${basic}` } });
  if (!res.ok) throw new Error(`뿌리오 인증 실패 (${res.status}) — 계정·인증키·발송 IP 등록을 확인하세요.`);
  const j = await res.json() as { token?: string };
  if (!j.token) throw new Error('뿌리오 토큰 응답 형식 오류');
  cachedToken = { token: j.token, expires: Date.now() + 23 * 60 * 60 * 1000 };
  return j.token;
}

/**
 * 개인화 대량 발송. message 안의 {이름}은 수신자별 이름으로 치환([*이름*] 변환).
 * 90바이트 초과 시 LMS 자동 전환. 500건씩 배치.
 */
export async function sendSms(recipients: SmsRecipient[], message: string, title = '행사 안내'): Promise<SmsResult> {
  if (!smsConfigured()) {
    return { ok: false, sent: 0, failed: recipients.length, errors: ['문자 미설정 — PPURIO_ACCOUNT·PPURIO_API_KEY·PPURIO_SENDER 를 등록하세요.'], msg_type: 'SMS' };
  }
  // 치환 반영 후 최대 길이 기준으로 SMS/LMS 판정
  const content = message.replace(/\{이름\}/g, '[*이름*]');
  const maxLen = recipients.reduce((m, r) => Math.max(m, smsBytes(message.replace(/\{이름\}/g, r.name || '보호자'))), 0);
  const msgType: 'SMS' | 'LMS' = maxLen > 90 ? 'LMS' : 'SMS';

  let sent = 0, failed = 0; const errors: string[] = [];
  let token: string;
  try { token = await getToken(); }
  catch (e) { return { ok: false, sent: 0, failed: recipients.length, errors: [e instanceof Error ? e.message : String(e)], msg_type: msgType }; }

  for (let i = 0; i < recipients.length; i += 500) {
    const batch = recipients.slice(i, i + 500);
    const body: Record<string, unknown> = {
      account: process.env.PPURIO_ACCOUNT,
      messageType: msgType,
      content,
      from: String(process.env.PPURIO_SENDER).replace(/\D/g, ''),
      duplicateFlag: 'N',
      targetCount: batch.length,
      targets: batch.map((r) => ({ to: r.phone, name: r.name || '보호자' })),
      refKey: `gwaa-${Date.now()}-${i}`,
    };
    if (msgType === 'LMS') body.subject = title.slice(0, 15);
    try {
      const res = await fetch(`${BASE}/v1/message`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await res.json().catch(() => ({} as { code?: string; description?: string }));
      if (res.ok) sent += batch.length;
      else { failed += batch.length; if (errors.length < 5) errors.push(String(j.description || `발송실패(HTTP ${res.status})`)); }
    } catch (e) { failed += batch.length; if (errors.length < 5) errors.push(e instanceof Error ? e.message : String(e)); }
  }
  return { ok: failed === 0, sent, failed, errors, msg_type: msgType };
}
