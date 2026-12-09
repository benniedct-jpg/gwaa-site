import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/adminAuth';
import { supaConfigured, db } from '@/lib/bookingsDb';

// 문의·신청 '답변 완료' 표시 — replied_at 한 칸만 바꾼다(다른 칸을 덮어쓰지 않도록 전체 행 upsert 대신 사용)
export async function POST(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const body = await req.json().catch(() => null) as { id?: unknown; replied?: unknown } | null;
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0 || typeof body?.replied !== 'boolean') return NextResponse.json({ error: '잘못된 요청' }, { status: 400 });
  const replied_at = body.replied ? new Date().toISOString() : null;
  const { data, error } = await db().from('applications').update({ replied_at }).eq('id', id).select('id,replied_at').maybeSingle();
  if (error) return NextResponse.json({ error: '저장 실패' }, { status: 500 });
  if (!data) return NextResponse.json({ error: '없는 항목' }, { status: 404 });
  return NextResponse.json({ ok: true, ...data });
}
