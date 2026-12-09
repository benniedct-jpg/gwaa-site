import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/adminAuth';
import { supaConfigured, db } from '@/lib/bookingsDb';

// 관리자 '행사 안내 자동 발송' 현황 — 최근 50건과 상태별 수 (전화번호는 가려서)
export async function GET(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const { data, error } = await db().from('event_notifications')
    .select('id,kind,channel,event_id,phone,name,status,attempts,last_error,sent_at,created_at').order('id', { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = ((data as Record<string, unknown>[]) ?? []).map((r) => ({ ...r, phone: String(r.phone ?? '').replace(/^(\d{3})\d+(\d{4})$/, '$1-****-$2') }));
  return NextResponse.json({ mode: process.env.NOTIFY_MODE === 'live' ? 'live' : 'dry', rows }, { headers: { 'Cache-Control': 'no-store' } });
}
