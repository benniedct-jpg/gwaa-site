import { after } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { sendTelegram } from '@/lib/telegram';

// 조용히 묻히면 안 되는 운영 장애(메일·문자 발송 실패, 연결 끊김)를 관리자 '오늘 할 일'에 남긴다.
// proposals 테이블에 kind:'system', category:'발송 실패'로 기록 — 처리 후 제안접수 탭에서 삭제.
// 새로 기록할 때는 관리자 텔레그램에도 1통 보낸다.
// 같은 내용은 6시간 안에 한 번만 기록(실패가 연달아 나도 목록이 도배되지 않게).
export const SYSTEM_FAIL = '발송 실패';
const WINDOW = 6 * 60 * 60 * 1000;

const mask = (to: string) => to.replace(/^(.).*(@.*)$/, '$1***$2').replace(/^(\d{3})\d+(\d{2})$/, '$1****$2');
// 오류 원문에 섞인 이메일·휴대전화는 기록·알림 전에 가린다. 가린 문구로 중복을 판단해야 같은 장애가 사람 수만큼 울리지 않는다.
const scrub = (text: string) => text
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '***@***')
  .replace(/(?<!\d)(?:\+?82[-. ]?)?0?1\d[-. ]?\d{3,4}[-. ]?\d{4}(?!\d)/g, '***-****-****');

// DB 조회·기록이 안 될 때도 한 번의 대량 발송에서 알림이 쏟아지지 않게 하는 예비 장치(인스턴스별 기억).
const recent = new Map<string, number>();

// 텔레그램은 응답을 늦추지 않게 응답 뒤에 보낸다. 요청 밖에서 불리면 after가 예외를 내므로 그때는 기다린다.
async function notify(text: string) {
  const run = async () => {
    const r = await sendTelegram(text);
    if (!r.sent && r.reason !== '텔레그램 설정 없음') console.error('[systemAlert] 텔레그램 알림 실패:', r.reason);
  };
  try { after(run); } catch { await run(); }
}

export async function flagSendFailure(channel: string, to: string, reason: string) {
  const canDb = supaConfigured();
  // DB 설정이 없는 프리뷰·로컬에서는 아무것도 하지 않는다. 운영에서 DB 설정이 빠진 경우는 그 자체가 장애라 알림은 보낸다.
  if (!canDb && process.env.VERCEL_ENV !== 'production') return;
  const message = scrub(`${channel} 발송 실패 — ${reason}`);
  const now = Date.now();
  if ((recent.get(message) ?? 0) > now - WINDOW) return;
  if (recent.size > 200) recent.clear();
  recent.set(message, now);
  if (canDb) {
    // 조회가 실패하면 '새 건'으로 본다 — DB 장애 때 알림이 빠지는 것보다 낫고, 반복은 위 recent가 막는다.
    try {
      const dup = await db().from('proposals').select('id', { count: 'exact', head: true })
        .eq('category', SYSTEM_FAIL).eq('message', message).gte('created_at', new Date(now - WINDOW).toISOString());
      if (!dup.error && (dup.count ?? 0) > 0) return;
    } catch { /* 조회 실패는 무시 */ }
    try {
      const { error } = await db().from('proposals').insert({ kind: 'system', category: SYSTEM_FAIL, name: channel, contact: to ? mask(to) : '', message, created_at: new Date(now).toISOString() });
      if (error) console.error('[systemAlert] 기록 실패:', error.message);
    } catch { /* 기록 실패는 무시 */ }
  }
  // sendTelegram은 throw하지 않고, 실패해도 다시 flagSendFailure를 부르지 않는다(무한 반복 방지).
  await notify(`[GWAA 관리자] ${message}\n확인: https://gwaa.or.kr/admin`);
}
