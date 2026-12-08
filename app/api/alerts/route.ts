import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { verifyAdmin } from '@/lib/adminAuth';

// 행사 오픈 알림 신청 (event_alerts)
// POST  공개 — { eventId, phone, name? } 저장(중복 신청은 조용히 성공 처리)
// GET   관리자 — ?eventId= 신청 목록

const normPhone = (v: unknown) => String(v ?? '').replace(/\D/g, '');

export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 503 });
  const body = await req.json().catch(() => ({})) as { eventId?: number; phone?: string; name?: string; subscribeAll?: boolean };

  const eventId = Number(body.eventId) || 0;
  const phone = normPhone(body.phone);
  const name = String(body.name ?? '').trim().slice(0, 30);
  const subscribeAll = body.subscribeAll === true;

  if (!eventId) return NextResponse.json({ error: '행사 정보가 없어요.' }, { status: 400 });
  if (!/^01\d{8,9}$/.test(phone)) return NextResponse.json({ error: '휴대폰 번호를 확인해 주세요.' }, { status: 400 });

  // 실존 행사만 (임의 event_id 적재 방지)
  const { data: ev } = await db().from('event_cards').select('id').eq('id', eventId).maybeSingle();
  if (!ev) return NextResponse.json({ error: '행사 정보가 없어요.' }, { status: 400 });

  // 재신청 시 기존 상시 구독(true)을 끄지 않도록, subscribe_all은 체크했을 때만 올린다
  const row: Record<string, unknown> = { event_id: eventId, phone };
  if (name) row.name = name;
  if (subscribeAll) { row.subscribe_all = true; row.opted_out_at = null; }
  const { error } = await db()
    .from('event_alerts')
    .upsert(row, { onConflict: 'event_id,phone' });
  if (error) return NextResponse.json({ error: '저장에 실패했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });

  const eventId = Number(req.nextUrl.searchParams.get('eventId')) || 0;
  const subscribersOnly = req.nextUrl.searchParams.get('subscribers') === '1';
  let q = db().from('event_alerts').select('id,event_id,name,phone,subscribe_all,created_at,notified_at,opted_out_at').order('created_at', { ascending: false });
  if (eventId) q = q.eq('event_id', eventId);
  if (subscribersOnly) q = q.eq('subscribe_all', true).is('opted_out_at', null);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: String(error.message) }, { status: 500 });
  return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
}
