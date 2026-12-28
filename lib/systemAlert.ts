import { supaConfigured, db } from '@/lib/bookingsDb';
import { sendTelegram } from '@/lib/telegram';

// 조용히 묻히면 안 되는 운영 장애(메일·문자 발송 실패, 연결 끊김)를 관리자 '오늘 할 일'에 남긴다.
// proposals 테이블에 kind:'system', category:'발송 실패'로 기록 — 처리 후 제안접수 탭에서 삭제.
// 새로 기록할 때는 관리자 텔레그램에도 1통 보낸다.
// 같은 내용은 6시간 안에 한 번만 기록(실패가 연달아 나도 목록이 도배되지 않게).
export const SYSTEM_FAIL = '발송 실패';

const mask = (to: string) => to.replace(/^(.).*(@.*)$/, '$1***$2').replace(/^(\d{3})\d+(\d{2})$/, '$1****$2');
// 발송 오류 원문에 섞인 이메일·휴대전화는 외부(텔레그램)로 내보내기 전에 가린다.
const scrub = (text: string) => text.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '***@***').replace(/01\d[- ]?\d{3,4}[- ]?\d{4}/g, '***-****-****');

export async function flagSendFailure(channel: string, to: string, reason: string) {
  if (!supaConfigured()) return; // 중복 방지 장치가 없는 환경(프리뷰 등)에선 텔레그램도 보내지 않는다
  const message = `${channel} 발송 실패 — ${reason}`;
  // 중복 조회가 실패하면 '새 건'으로 본다 — DB 장애 때 알림이 빠지는 것보다 겹치는 편이 낫다.
  try {
    const since = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
    const dup = await db().from('proposals').select('id', { count: 'exact', head: true })
      .eq('category', SYSTEM_FAIL).eq('message', message).gte('created_at', since);
    if ((dup.count ?? 0) > 0) return;
  } catch { /* 조회 실패는 무시 */ }
  try {
    await db().from('proposals').insert({ kind: 'system', category: SYSTEM_FAIL, name: channel, contact: to ? mask(to) : '', message, created_at: new Date().toISOString() });
  } catch { /* 기록 실패는 무시 */ }
  // sendTelegram은 throw하지 않는다. 실패해도 여기서 다시 기록하지 않음(무한 반복 방지).
  await sendTelegram(`[GWAA 관리자] ${scrub(message)}\n확인: https://gwaa.or.kr/admin`);
}
