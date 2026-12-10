import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin, verifyStaff } from '@/lib/adminAuth';
import { db, supaConfigured } from '@/lib/bookingsDb';

// 현장 입장 처리(스태프·관리자). 노출 정보는 최소: 이름 앞부분·연락처 끝 4자리·인원·권종·자리.
const KST = 9 * 3600 * 1000;
const today = () => new Date(Date.now() + KST).toISOString().slice(0, 10);
const allowed = (req: NextRequest) => verifyStaff(req.cookies.get('gwaa_staff')?.value) || verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value);

type Row = Record<string, unknown>;

// 다른 사이트에서 보낸 요청 차단(쿠키 sameSite=strict에 더해 출처 확인)
const sameOrigin = (req: NextRequest) => { const o = req.headers.get('origin'); if (!o) return true; try { return new URL(o).host === req.headers.get('host'); } catch { return false; } };

// 입장 처리 대상 행사: 종료되지 않았고, 시작 3일 전부터 종료일까지
async function activeEvents() {
  const { data } = await db().from('event_cards').select('id,title,start_date,end_date,status');
  const t = today(); const soon = new Date(Date.now() + KST + 3 * 86400000).toISOString().slice(0, 10);
  return ((data as Row[]) ?? []).filter((e) => e.status !== 'ended' && e.start_date && String(e.start_date) <= soon && String(e.end_date || e.start_date) >= t)
    .map((e) => ({ id: Number(e.id), title: String(e.title), start_date: e.start_date, end_date: e.end_date }))
    .sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)));
}

export async function GET(req: NextRequest) {
  if (!allowed(req)) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const events = await activeEvents();
  const want = Number(req.nextUrl.searchParams.get('event_id'));
  const ev = events.find((e) => e.id === want) ?? events[0];
  if (!ev) return NextResponse.json({ events, event: null, bookings: [] });
  const { data, error } = await db().from('bookings')
    .select('id,name,phone,headcount,booking_type,booking_label,zone,site,checked_in_at')
    .eq('event_id', ev.id).eq('status', 'paid').order('id');
  if (error) return NextResponse.json({ error: '불러오지 못했어요.' }, { status: 500 });
  const bookings = ((data as Row[]) ?? []).map((b) => ({
    id: Number(b.id), name: String(b.name ?? '').split('/')[0].trim(), last4: String(b.phone ?? '').replace(/\D/g, '').slice(-4),
    headcount: Number(b.headcount) || 0, type: b.booking_type ?? '', label: b.booking_label ?? '', zone: b.zone ?? '', site: b.site ?? '',
    checked_in_at: b.checked_in_at ?? null,
  }));
  return NextResponse.json({ events, event: ev, bookings }, { headers: { 'Cache-Control': 'no-store' } });
}

// POST {id, undo?} — 입장 처리 또는 되돌리기. 대상 행사(현재 진행 범위)·입금 확정 예약만.
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: '허용되지 않은 요청이에요.' }, { status: 403 });
  if (!allowed(req)) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const { id, undo } = (await req.json().catch(() => ({}))) as { id?: unknown; undo?: unknown };
  if (!Number.isInteger(id) || (id as number) <= 0) return NextResponse.json({ error: '잘못된 요청이에요.' }, { status: 400 });
  const { data: b } = await db().from('bookings').select('id,event_id,status,checked_in_at,checkin_count').eq('id', id as number).maybeSingle();
  const row = b as Row | null;
  if (!row) return NextResponse.json({ error: '예약을 찾을 수 없어요.' }, { status: 404 });
  if (row.status !== 'paid') return NextResponse.json({ error: '입금 확정된 예약이 아니에요.' }, { status: 400 });
  const events = await activeEvents();
  if (!events.some((e) => e.id === Number(row.event_id))) return NextResponse.json({ error: '지금 입장을 받는 행사의 예약이 아니에요.' }, { status: 400 });

  // checkin_count는 /api/tickets/checkin과 같이 '누적 확인 횟수'라 취소해도 줄이지 않는다
  if (undo === true) {
    if (!row.checked_in_at) return NextResponse.json({ error: '이미 입장 취소된 예약이에요. 목록을 새로 불러올게요.', stale: true }, { status: 409 });
    // 읽은 입장 기록과 같을 때만 지운다 — 그사이 다른 스태프가 바꿨으면 최신 상태를 돌려준다
    const { data: upd, error } = await db().from('bookings').update({ checked_in_at: null }).eq('id', id as number).eq('status', 'paid').eq('checked_in_at', row.checked_in_at as string).select('id');
    if (error) return NextResponse.json({ error: '처리하지 못했어요.' }, { status: 500 });
    if (!upd?.length) return NextResponse.json({ error: '다른 스태프가 먼저 바꿨어요. 목록을 새로 불러올게요.', stale: true }, { status: 409 });
    return NextResponse.json({ ok: true, checked_in_at: null });
  }
  if (row.checked_in_at) return NextResponse.json({ ok: true, already: true, checked_in_at: row.checked_in_at });
  const at = new Date().toISOString();
  // 동시에 두 스태프가 눌러도 처음 한 번만 기록
  const { data: upd, error } = await db().from('bookings').update({ checked_in_at: at, checkin_count: (Number(row.checkin_count) || 0) + 1 })
    .eq('id', id as number).eq('status', 'paid').is('checked_in_at', null).select('checked_in_at');
  if (error) return NextResponse.json({ error: '처리하지 못했어요.' }, { status: 500 });
  if (!upd?.length) return NextResponse.json({ error: '예약 상태가 바뀌었어요. 목록을 새로 불러올게요.', stale: true }, { status: 409 });
  return NextResponse.json({ ok: true, checked_in_at: at });
}
