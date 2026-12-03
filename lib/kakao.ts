// 카카오 알림톡/친구톡 발송 — 뿌리오 /v1/kakao
// 환경변수: PPURIO_ACCOUNT · PPURIO_API_KEY · PPURIO_KAKAO_PROFILE(예: @강원도반려동물협회)
// 토큰은 lib/sms.ts의 캐시 재사용 불가(별도 모듈) — 여기서 독립 관리

const BASE = 'https://message.ppurio.com';

export type KakaoRecipient = { phone: string; name?: string; variables?: Record<string, string> };
export type KakaoResult = { ok: boolean; sent: number; failed: number; errors: string[] };

export function kakaoConfigured() {
  return !!(process.env.PPURIO_ACCOUNT && process.env.PPURIO_API_KEY && process.env.PPURIO_KAKAO_PROFILE);
}

let _token: { value: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (_token && _token.expires > Date.now()) return _token.value;
  const basic = Buffer.from(`${process.env.PPURIO_ACCOUNT}:${process.env.PPURIO_API_KEY}`).toString('base64');
  const res = await fetch(`${BASE}/v1/token`, { method: 'POST', headers: { Authorization: `Basic ${basic}` } });
  if (!res.ok) {
    const j = await res.json().catch(() => ({})) as { description?: string };
    throw new Error(`뿌리오 인증 실패 (${res.status}) — ${j.description ?? '계정·인증키·발송 IP 등록을 확인하세요.'}`);
  }
  const j = await res.json() as { token?: string };
  if (!j.token) throw new Error('뿌리오 토큰 응답 형식 오류');
  _token = { value: j.token, expires: Date.now() + 23 * 60 * 60 * 1000 };
  return _token.value;
}

/**
 * 알림톡 발송. templateCode + content(변수 치환 전 원문) 필요.
 * targets의 variables로 #{변수명} → 실제값 치환 (뿌리오 서버 처리).
 */
export async function sendAlimtalk(
  recipients: KakaoRecipient[],
  templateCode: string,
  content: string,
): Promise<KakaoResult> {
  if (!kakaoConfigured()) return { ok: false, sent: 0, failed: recipients.length, errors: ['카카오 미설정 — PPURIO_KAKAO_PROFILE을 등록하세요.'] };
  return _send(recipients, 'ALT', content, templateCode);
}

/**
 * 친구톡(채널 친구 대상) 자유 형식 텍스트 발송.
 */
export async function sendFriendtalk(
  recipients: KakaoRecipient[],
  content: string,
): Promise<KakaoResult> {
  if (!kakaoConfigured()) return { ok: false, sent: 0, failed: recipients.length, errors: ['카카오 미설정 — PPURIO_KAKAO_PROFILE을 등록하세요.'] };
  return _send(recipients, 'FT', content);
}

async function _send(
  recipients: KakaoRecipient[],
  messageType: 'ALT' | 'FT',
  content: string,
  templateCode?: string,
): Promise<KakaoResult> {
  let sent = 0, failed = 0;
  const errors: string[] = [];

  let token: string;
  try { token = await getToken(); }
  catch (e) { return { ok: false, sent: 0, failed: recipients.length, errors: [e instanceof Error ? e.message : String(e)] }; }

  for (let i = 0; i < recipients.length; i += 500) {
    const batch = recipients.slice(i, i + 500);
    const body: Record<string, unknown> = {
      account: process.env.PPURIO_ACCOUNT,
      messageType,
      senderProfile: process.env.PPURIO_KAKAO_PROFILE,
      content,
      targetCount: batch.length,
      targets: batch.map((r) => ({
        to: r.phone,
        name: r.name || '보호자',
        ...(r.variables ? { variables: r.variables } : {}),
      })),
    };
    if (templateCode) body.templateCode = templateCode;

    try {
      const res = await fetch(`${BASE}/v1/kakao`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await res.json().catch(() => ({} as { description?: string }));
      if (res.ok) sent += batch.length;
      else { failed += batch.length; if (errors.length < 5) errors.push(String((j as {description?: string}).description || `발송실패(HTTP ${res.status})`)); }
    } catch (e) { failed += batch.length; if (errors.length < 5) errors.push(e instanceof Error ? e.message : String(e)); }
  }
  return { ok: failed === 0, sent, failed, errors };
}
