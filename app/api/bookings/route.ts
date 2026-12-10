import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db, activeBookings, isSiteFree, newOrderId, newTicketToken, type Booking } from '@/lib/bookingsDb';
import { verifyAdmin } from '@/lib/adminAuth';
import { sendTicketEmail, sendReminderEmail } from '@/lib/email';
import { isBookingOpen } from '@/lib/bookingOpen';

function isAdmin(req: NextRequest) {
  return verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value);
}

// 제출 허용 필드 (결제·티켓 관련 컬럼은 서버가 채움)
const ALLOWED = [
  'event_id', 'booking_type', 'booking_label', 'date_label', 'booking_dates',
  'zone', 'site', 'headcount', 'tshirt_sizes', 'name', 'phone', 'email',
  'pet_name', 'pet_breed', 'pet_age', 'pet_vaccine', 'request', 'amount',
  'agree_privacy', 'agree_portrait', 'pay_method',
];
function pick(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const k of ALLOWED) if (k in body) out[k] = body[k];
  return out;
}

// 요금 하한 검증 — 금액은 브라우저가 계산해 보내므로 조작(예: 100원 결제)될 수 있다.
// 예약 위젯(BookingFlow)의 요금표 중 '가장 싼 조합'보다 낮은 금액은 서버에서 거부한다.
// ※ BookingFlow.tsx 의 요금 상수가 바뀌면 여기도 함께 수정.
const DAY_PRICE = 20000;        // 당일권 1인
const MIN_CAMP_BASE = 135000;   // 2박3일 최저 존(넓은 일반존) · 기본 2인
const MIN_EXTRA_PERSON = 30000; // 기본 2인 초과 1인당 최저(낭만기버존)
const MAX_HEADCOUNT = 30;
const MAX_AMOUNT = 5_000_000;

function minAmount(bookingType: unknown, headcount: number): number {
  if (bookingType === 'day') return DAY_PRICE * headcount;
  return MIN_CAMP_BASE + Math.max(0, headcount - 2) * MIN_EXTRA_PERSON;
}

// ── GET: 관리자=전체 / 공개=잔여석(site+dates만) ──
export async function GET(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json([], { status: 200 });
  const eventId = Number(req.nextUrl.searchParams.get('event') ?? '0');

  // 예약 위젯의 잔여석 조회(mode=availability)는 관리자 로그인 상태여도 '활성 예약만' 반환해야 함
  // (관리자 전체목록은 취소분까지 포함 → 예약 위젯이 취소된 자리를 예약됨으로 오인하는 것 방지)
  const availabilityOnly = req.nextUrl.searchParams.get('mode') === 'availability';

  if (isAdmin(req) && !availabilityOnly) {
    let q = db().from('bookings').select('*').order('id', { ascending: false });
    if (eventId) q = q.eq('event_id', eventId);
    const { data, error } = await q;
    if (error) { console.error('[bookings]', error.message); return NextResponse.json({ error: '처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 }); }
    return NextResponse.json(data ?? []);
  }

  try {
    const rows = await activeBookings(eventId);
    return NextResponse.json(rows.map((r) => ({ site: r.site, booking_dates: r.booking_dates ?? [] })), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[bookings]', e); return NextResponse.json({ error: '처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}

// ── POST: 예약 접수(결제 대기 pending 생성) ──
export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== 'object') return NextResponse.json({ error: '요청 형식이 올바르지 않아요.' }, { status: 400 });
  const body = pick(raw as Record<string, unknown>);
  // 예약을 연 행사만 접수(닫힌·없는 행사로 예약을 만들거나 안내 메일을 보내는 것 차단)
  if (!isBookingOpen(body.event_id)) return NextResponse.json({ error: '지금은 예약을 받지 않는 행사예요.' }, { status: 403 });
  if (!body.name || !body.phone || !body.email) {
    return NextResponse.json({ error: '필수 정보가 누락되었습니다.' }, { status: 400 });
  }
  const headcount = Number(body.headcount);
  const amount = Number(body.amount);
  if (!Number.isInteger(headcount) || headcount < 1 || headcount > MAX_HEADCOUNT) {
    return NextResponse.json({ error: '인원 수가 올바르지 않습니다.' }, { status: 400 });
  }
  if (!Number.isInteger(amount) || amount > MAX_AMOUNT || amount < minAmount(body.booking_type, headcount)) {
    return NextResponse.json({ error: '결제 금액이 올바르지 않습니다. 새로고침 후 다시 시도해 주세요.' }, { status: 400 });
  }
  body.headcount = headcount;
  body.amount = amount;

  const eventId = Number(body.event_id) || 0;
  const site = typeof body.site === 'string' ? body.site : '';
  const dates = Array.isArray(body.booking_dates) ? (body.booking_dates as unknown[]).filter((d): d is string => typeof d === 'string') : [];
  const needsSite = body.booking_type !== 'day' && !!site;

  // 협회 자체 사용 등으로 마감한 A·D·E 구역 + 개별 마감 사이트(C8·F4 일부) — 온라인 예약 차단(방어)
  const BLOCKED_SITE_IDS = new Set(['C2', 'C8', 'F4-1', 'F4-2', 'F4-3', 'F4-11', 'F4-12', 'F4-14']);
  if (/^[ADE]\d+$/.test(site) || BLOCKED_SITE_IDS.has(site)) return NextResponse.json({ error: 'SITE_BLOCKED' }, { status: 409 });

  if (needsSite) {
    const free = await isSiteFree(eventId, site, dates);
    if (!free) return NextResponse.json({ error: 'SITE_TAKEN' }, { status: 409 });
  }

  const orderId = newOrderId(eventId);
  const ticketToken = newTicketToken(); // 접수 즉시 발급 → 고객 '내 예약 확인' 링크. 입금확정(paid) 시 QR 입장권으로 유효화
  const record = {
    ...body,
    status: 'pending',
    order_id: orderId,
    ticket_token: ticketToken,
    created_at: new Date().toISOString(),
  };
  const { data, error } = await db().from('bookings').insert(record).select('id, order_id, amount, ticket_token').single();
  if (error) { console.error('[bookings]', error.message); return NextResponse.json({ error: '처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 }); }

  // 계좌이체 예약(=미입금 접수)엔 접수 즉시 '입금 안내' 메일 자동 발송.
  // (카드는 성공 시 입장권 메일, 실패·취소 시 /api/bookings/remind 에서 발송)
  if (body.pay_method === 'transfer' && body.email) {
    try { await sendReminderEmail({ ...record, id: data?.id } as unknown as Booking, '', undefined, false, 'receipt'); } catch { /* 메일 실패해도 예약 접수는 성공 처리 */ }
  }

  return NextResponse.json({ ok: true, id: data?.id, order_id: data?.order_id, amount: data?.amount, ticket_token: data?.ticket_token });
}

// ── PATCH: 예약 상태 변경 (관리자 전용) — 취소(자리 해제) / 입금확정 ──
export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const body = await req.json() as { id?: number; action?: string };
  const id = Number(body.id) || 0;
  if (!id) return NextResponse.json({ error: '예약 id가 필요합니다.' }, { status: 400 });
  // cancel → cancelled(자리 즉시 해제) / confirm → paid(입금 확정, 자리 영구 점유) / pending → 대기 복원
  const map: Record<string, string> = { cancel: 'cancelled', confirm: 'paid', pending: 'pending' };
  const status = map[body.action || ''];
  if (!status) return NextResponse.json({ error: '허용되지 않은 작업입니다.' }, { status: 400 });
  // 허용 상태 전이: 확정은 대기(pending)에서만, 대기 복원은 취소·대기에서만 (취소 건 확정·확정 반복 시 입장권 재발송 방지)
  const FROM: Record<string, string[]> = { cancel: ['pending', 'paid'], confirm: ['pending'], pending: ['cancelled', 'pending'] };
  const { data, error } = await db().from('bookings').update({ status }).eq('id', id).in('status', FROM[body.action || '']).select('*').maybeSingle();
  if (error) { console.error('[bookings]', error.message); return NextResponse.json({ error: '처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 }); }
  if (!data) return NextResponse.json({ error: '지금 상태에서는 할 수 없는 작업이에요. 새로고침 후 다시 확인해 주세요.' }, { status: 409 });

  // 입금확정 시 입장권(QR) 이메일 자동 발송 — 확정 자체는 성공 처리하고, 메일 결과는 mail 필드로 반환(실패해도 확정은 유지)
  let mail: { sent: boolean; reason?: string } | undefined;
  if (body.action === 'confirm') {
    const booking = data as Booking;
    if (!booking.email) {
      mail = { sent: false, reason: '예약자 이메일 없음' };
    } else {
      let token = booking.ticket_token as string | undefined;
      if (!token) {
        token = newTicketToken();
        await db().from('bookings').update({ ticket_token: token }).eq('id', id);
      }
      try {
        mail = await sendTicketEmail({ ...booking, ticket_token: token }, token);
        if (mail.sent) { try { await db().from('bookings').update({ ticket_sent_at: new Date().toISOString() }).eq('id', id); } catch { /* noop */ } }
      } catch (e) {
        mail = { sent: false, reason: e instanceof Error ? e.message : String(e) };
      }
    }
  }
  return NextResponse.json({ ok: true, id: data?.id, status: data?.status, mail });
}
