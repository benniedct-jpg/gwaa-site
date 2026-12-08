import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db, type Booking } from '@/lib/bookingsDb';
import { verifyAdmin } from '@/lib/adminAuth';
import { isQuietHoursKST } from '@/lib/newsletter';
import { sendSms, type SmsRecipient } from '@/lib/sms';

export const maxDuration = 120;

// 안내문자 발송 (관리자) — 발송은 lib/sms (뿌리오)
// body: { event_id?, message, testTo?, audience? }  ·  {이름} 치환 지원
// audience: 'bookings'(기본, 결제완료 참가자) | 'alerts'(오픈 알림 신청자 — 발송 후 notified_at 기록) | 'subscribers'(상시 구독자 — 광고 표기 자동)
export async function POST(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const { event_id, message, testTo, audience } = await req.json() as { event_id?: number; message?: string; testTo?: string; audience?: string };
  if (!message || !message.trim()) return NextResponse.json({ error: '문구를 입력해 주세요.' }, { status: 400 });
  const title = '행사 안내';

  // 상시 구독자 발송 = 광고성 정보 — (광고) 표기와 수신거부 안내를 법정 요건에 맞게 자동 보정
  let msgBase = message.trim();
  if (audience === 'subscribers') {
    if (!msgBase.startsWith('(광고)')) msgBase = '(광고) ' + msgBase;
    if (!msgBase.includes('/unsubscribe')) msgBase += '\n무료거부 gwaa.or.kr/unsubscribe';
  }

  if (testTo) {
    const ph = String(testTo).replace(/\D/g, '');
    if (!/^01\d{8,9}$/.test(ph)) return NextResponse.json({ error: '테스트 번호 형식이 올바르지 않습니다.' }, { status: 400 });
    const r = await sendSms([{ phone: ph, name: '테스트' }], msgBase, title);
    return NextResponse.json({ mode: 'test', to: ph, ...r });
  }

  const eid = Number(event_id) || 0;
  const seen = new Set<string>(); const recips: SmsRecipient[] = [];
  const push = (phone: unknown, name: unknown, fallback: string) => {
    const ph = String(phone || '').replace(/\D/g, '');
    if (!/^01\d{8,9}$/.test(ph) || seen.has(ph)) return; seen.add(ph);
    recips.push({ phone: ph, name: String(name || '').split('/')[0].trim() || fallback });
  };

  if (audience === 'subscribers') {
    if (isQuietHoursKST()) return NextResponse.json({ error: '밤 9시~아침 8시에는 광고성 소식을 보낼 수 없어요.' }, { status: 400 });
    // 상시 행사 소식 구독자 전체 (행사 무관)
    const { data } = await db().from('event_alerts').select('name,phone').eq('subscribe_all', true).is('opted_out_at', null);
    for (const a of (data as { name?: string | null; phone: string }[] ?? [])) push(a.phone, a.name, '보호자');
    if (!recips.length) return NextResponse.json({ error: '상시 구독자가 없습니다.', total: 0 }, { status: 400 });
    const r = await sendSms(recips, msgBase, '행사 소식');
    return NextResponse.json({ mode: 'subscribers', total: recips.length, ...r });
  }

  if (audience === 'alerts') {
    // 오픈 알림 신청자 — 행사 지정 필수
    if (!eid) return NextResponse.json({ error: '오픈 알림 발송은 행사를 선택해야 합니다.' }, { status: 400 });
    const { data } = await db().from('event_alerts').select('name,phone').eq('event_id', eid);
    for (const a of (data as { name?: string | null; phone: string }[] ?? [])) push(a.phone, a.name, '보호자');
    if (!recips.length) return NextResponse.json({ error: '오픈 알림 신청자가 없습니다.', total: 0 }, { status: 400 });
    const r = await sendSms(recips, msgBase, title);
    if (r.sent > 0) {
      await db().from('event_alerts').update({ notified_at: new Date().toISOString() }).eq('event_id', eid).is('notified_at', null);
    }
    return NextResponse.json({ mode: 'alerts', total: recips.length, ...r });
  }

  let q = db().from('bookings').select('name,phone,status,event_id').eq('status', 'paid');
  if (eid) q = q.eq('event_id', eid);
  const { data } = await q;
  for (const b of (data as Booking[] ?? [])) push(b.phone, b.name, '참가자');
  if (!recips.length) return NextResponse.json({ error: '발송 대상(결제완료·전화번호 보유)이 없습니다.', total: 0 }, { status: 400 });
  const r = await sendSms(recips, msgBase, title);
  return NextResponse.json({ mode: 'all', total: recips.length, ...r });
}
