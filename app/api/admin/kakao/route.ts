import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db, type Booking } from '@/lib/bookingsDb';
import { verifyAdmin } from '@/lib/adminAuth';
import { sendAlimtalk, sendFriendtalk, type KakaoRecipient } from '@/lib/kakao';

export const maxDuration = 120;

// 카카오 알림톡/친구톡 발송 (관리자) — 발송은 lib/kakao (뿌리오 /v1/kakao)
// body: { msgType, event_id?, message, templateCode?, testTo?, audience? }
// msgType: 'ALT'(알림톡 기본형) | 'FT'(친구톡)
export async function POST(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const { msgType = 'ALT', event_id, message, templateCode, testTo, audience } = await req.json() as {
    msgType?: 'ALT' | 'FT'; event_id?: number; message?: string; templateCode?: string; testTo?: string; audience?: string;
  };
  if (!message || !message.trim()) return NextResponse.json({ error: '문구를 입력해 주세요.' }, { status: 400 });
  if (msgType === 'ALT' && !templateCode) return NextResponse.json({ error: '알림톡은 템플릿 코드가 필요합니다.' }, { status: 400 });

  const content = message.trim();

  const doSend = (recips: KakaoRecipient[]) =>
    msgType === 'ALT' ? sendAlimtalk(recips, templateCode!, content) : sendFriendtalk(recips, content);

  if (testTo) {
    const ph = String(testTo).replace(/\D/g, '');
    if (!/^01\d{8,9}$/.test(ph)) return NextResponse.json({ error: '테스트 번호 형식이 올바르지 않습니다.' }, { status: 400 });
    const r = await doSend([{ phone: ph, name: '테스트' }]);
    return NextResponse.json({ mode: 'test', to: ph, ...r });
  }

  const eid = Number(event_id) || 0;
  const seen = new Set<string>(); const recips: KakaoRecipient[] = [];
  const push = (phone: unknown, name: unknown, fallback: string) => {
    const ph = String(phone || '').replace(/\D/g, '');
    if (!/^01\d{8,9}$/.test(ph) || seen.has(ph)) return; seen.add(ph);
    recips.push({ phone: ph, name: String(name || '').split('/')[0].trim() || fallback });
  };

  if (audience === 'subscribers') {
    const { data } = await db().from('event_alerts').select('name,phone').eq('subscribe_all', true);
    for (const a of (data as { name?: string | null; phone: string }[] ?? [])) push(a.phone, a.name, '보호자');
    if (!recips.length) return NextResponse.json({ error: '상시 구독자가 없습니다.', total: 0 }, { status: 400 });
    const r = await doSend(recips);
    return NextResponse.json({ mode: 'subscribers', total: recips.length, ...r });
  }

  if (audience === 'alerts') {
    if (!eid) return NextResponse.json({ error: '오픈 알림 발송은 행사를 선택해야 합니다.' }, { status: 400 });
    const { data } = await db().from('event_alerts').select('name,phone').eq('event_id', eid);
    for (const a of (data as { name?: string | null; phone: string }[] ?? [])) push(a.phone, a.name, '보호자');
    if (!recips.length) return NextResponse.json({ error: '오픈 알림 신청자가 없습니다.', total: 0 }, { status: 400 });
    const r = await doSend(recips);
    return NextResponse.json({ mode: 'alerts', total: recips.length, ...r });
  }

  let q = db().from('bookings').select('name,phone,status,event_id').eq('status', 'paid');
  if (eid) q = q.eq('event_id', eid);
  const { data } = await q;
  for (const b of (data as Booking[] ?? [])) push(b.phone, b.name, '참가자');
  if (!recips.length) return NextResponse.json({ error: '발송 대상(결제완료·전화번호 보유)이 없습니다.', total: 0 }, { status: 400 });
  const r = await doSend(recips);
  return NextResponse.json({ mode: 'all', total: recips.length, ...r });
}
