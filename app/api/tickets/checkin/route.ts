import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db, getByToken } from '@/lib/bookingsDb';
import { clientIp, lockedMinutes, recordFail } from '@/lib/security/rateLimit';

// 현장 스텝 입장 확인(체크인). 스텝 코드로 보호.
export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const { token, code } = await req.json() as { token?: string; code?: string };
  if (!token) return NextResponse.json({ error: '토큰이 없습니다.' }, { status: 400 });

  const staffCode = process.env.STAFF_CODE;
  if (!staffCode) return NextResponse.json({ error: '체크인 서비스를 사용할 수 없습니다.' }, { status: 503 });
  // 스텝 코드 무작위 대입 방지 — 같은 IP에서 1시간 내 10회 틀리면 15분 잠금
  const ip = clientIp(req.headers);
  const mins = await lockedMinutes('staff', ip);
  if (mins > 0) return NextResponse.json({ error: `스텝 코드 입력 오류가 많아 잠시 제한되었습니다. 약 ${mins}분 후 다시 시도해 주세요.` }, { status: 429 });
  if (code !== staffCode) {
    await recordFail('staff', ip, 10, 15 * 60 * 1000);
    return NextResponse.json({ error: '스텝 코드가 올바르지 않습니다.' }, { status: 401 });
  }

  const b = await getByToken(token);
  if (!b) return NextResponse.json({ error: '유효하지 않은 입장권입니다.' }, { status: 404 });
  if (b.status !== 'paid') return NextResponse.json({ error: '결제 완료된 입장권이 아닙니다.' }, { status: 400 });

  const already = !!b.checked_in_at;
  const { error } = await db().from('bookings').update({
    checked_in_at: b.checked_in_at || new Date().toISOString(),
    checkin_count: (Number(b.checkin_count) || 0) + 1,
  }).eq('ticket_token', token);
  if (error) { console.error('[tickets/checkin]', error.message); return NextResponse.json({ error: '처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 }); }

  return NextResponse.json({
    ok: true, already,
    site: b.site, zone: b.zone, headcount: b.headcount, booking_type: b.booking_type,
    booking_label: b.booking_label, name: b.name, checked_in_at: b.checked_in_at || new Date().toISOString(),
  });
}
