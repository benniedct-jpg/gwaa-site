import { checkTelegram, telegramConfigured } from '@/lib/telegram';

// 외부 연결 상태 점검 — 실제 메일을 보내지 않고 확인한다.
// 메일: 앱스스크립트에 비밀값만 보내고 수신자를 비워 두면, 비밀값이 맞을 때 'no recipient'로 답한다(발송 없음).
export type Check = { key: string; label: string; ok: boolean; detail: string };

async function checkMail(): Promise<Check> {
  const url = process.env.MAIL_WEBHOOK_URL;
  if (!url) {
    return process.env.RESEND_API_KEY
      ? { key: 'mail', label: '이메일', ok: true, detail: 'Resend 설정됨' }
      : { key: 'mail', label: '이메일', ok: false, detail: '메일 발송 설정 없음 (MAIL_WEBHOOK_URL)' };
  }
  if (!process.env.MAIL_WEBHOOK_SECRET) return { key: 'mail', label: '이메일', ok: false, detail: 'MAIL_WEBHOOK_SECRET 없음 — 앱스스크립트가 거절해요' };
  try {
    const res = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, redirect: 'follow',
      body: JSON.stringify({ secret: process.env.MAIL_WEBHOOK_SECRET }),
      signal: AbortSignal.timeout(15000),
    });
    const j = await res.json().catch(() => ({} as { error?: string }));
    if (j.error === 'no recipient') return { key: 'mail', label: '이메일', ok: true, detail: '앱스스크립트 연결 정상' };
    if (j.error === 'unauthorized') return { key: 'mail', label: '이메일', ok: false, detail: '비밀값 불일치 — 앱스스크립트와 Vercel 값을 맞춰 주세요' };
    return { key: 'mail', label: '이메일', ok: false, detail: `예상 밖 응답 (${res.status}${j.error ? ` · ${j.error}` : ''})` };
  } catch (e) {
    return { key: 'mail', label: '이메일', ok: false, detail: `연결 실패: ${e instanceof Error ? e.message : String(e)}` };
  }
}

const has = (...names: string[]) => names.every((n) => !!process.env[n]);

async function checkAlert(): Promise<Check> {
  const base = { key: 'telegram', label: '관리자 알림(텔레그램)' };
  if (!telegramConfigured()) return { ...base, ok: false, detail: '텔레그램 설정 없음 (TELEGRAM_BOT_TOKEN·TELEGRAM_CHAT_ID)' };
  const r = await checkTelegram();
  return { ...base, ok: r.ok, detail: r.ok ? '설정됨' : r.reason ?? '연결 실패' };
}

export async function runHealthChecks(): Promise<Check[]> {
  const [mail, telegram] = await Promise.all([checkMail(), checkAlert()]);
  return [
    mail,
    { key: 'sms', label: '문자(뿌리오)', ok: has('PPURIO_ACCOUNT', 'PPURIO_API_KEY', 'PPURIO_SENDER'), detail: has('PPURIO_ACCOUNT', 'PPURIO_API_KEY', 'PPURIO_SENDER') ? '설정됨' : '뿌리오 설정 빠짐' },
    { key: 'kakao', label: '카카오 알림톡', ok: has('PPURIO_ACCOUNT', 'PPURIO_API_KEY', 'PPURIO_KAKAO_PROFILE'), detail: has('PPURIO_KAKAO_PROFILE') ? '설정됨 (템플릿 승인은 뿌리오에서 확인)' : '발신프로필 설정 빠짐' },
    { key: 'pay', label: '카드결제(포트원)', ok: has('NEXT_PUBLIC_PORTONE_STORE_ID', 'NEXT_PUBLIC_PORTONE_CHANNEL_KEY', 'PORTONE_API_SECRET'), detail: has('NEXT_PUBLIC_PORTONE_STORE_ID', 'NEXT_PUBLIC_PORTONE_CHANNEL_KEY', 'PORTONE_API_SECRET') ? '설정됨' : '포트원 설정 빠짐' },
    { key: 'db', label: '데이터베이스', ok: has('SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY') || has('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'), detail: '설정 여부' },
    telegram,
  ];
}
