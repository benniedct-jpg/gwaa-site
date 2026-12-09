import { supaConfigured, db } from '@/lib/bookingsDb';

// 조용히 묻히면 안 되는 운영 장애(메일·문자 발송 실패, 연결 끊김)를 관리자 '오늘 할 일'에 남긴다.
// proposals 테이블에 kind:'system', category:'발송 실패'로 기록 — 처리 후 제안접수 탭에서 삭제.
// 같은 내용은 6시간 안에 한 번만 기록(실패가 연달아 나도 목록이 도배되지 않게).
export const SYSTEM_FAIL = '발송 실패';

const mask = (to: string) => to.replace(/^(.).*(@.*)$/, '$1***$2').replace(/^(\d{3})\d+(\d{2})$/, '$1****$2');

export async function flagSendFailure(channel: string, to: string, reason: string) {
  if (!supaConfigured()) return;
  try {
    const message = `${channel} 발송 실패 — ${reason}`;
    const since = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
    const dup = await db().from('proposals').select('id', { count: 'exact', head: true })
      .eq('category', SYSTEM_FAIL).eq('message', message).gte('created_at', since);
    if ((dup.count ?? 0) > 0) return;
    await db().from('proposals').insert({ kind: 'system', category: SYSTEM_FAIL, name: channel, contact: to ? mask(to) : '', message, created_at: new Date().toISOString() });
  } catch { /* 기록 실패는 무시 */ }
}
