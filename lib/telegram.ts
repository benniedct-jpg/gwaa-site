// 관리자 텔레그램 알림 — 봇 API 직접 호출(무료). 요청 URL에 토큰이 들어가므로 예외 메시지는 밖으로 내보내지 않는다.
type Result = { ok: boolean; reason?: string };

export const telegramConfigured = () => !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;

async function call(method: 'getChat' | 'sendMessage', body?: object): Promise<Result> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body ?? {}),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const j = await res.json().catch(() => ({} as { ok?: boolean }));
    return res.ok && j.ok ? { ok: true } : { ok: false, reason: `예상 밖 응답 (${res.status})` };
  } catch {
    return { ok: false, reason: '연결 실패' };
  }
}

export async function sendTelegram(text: string): Promise<{ sent: boolean; reason?: string }> {
  if (!telegramConfigured()) return { sent: false, reason: '텔레그램 설정 없음' };
  const r = await call('sendMessage', { chat_id: process.env.TELEGRAM_CHAT_ID, text: text.slice(0, 1000), link_preview_options: { is_disabled: true } });
  return { sent: r.ok, reason: r.reason };
}

// 토큰과 받는 대화방을 함께 확인(발송 없음) — 대화방 번호가 틀려도 잡힌다.
export const checkTelegram = () => call('getChat', { chat_id: process.env.TELEGRAM_CHAT_ID });
