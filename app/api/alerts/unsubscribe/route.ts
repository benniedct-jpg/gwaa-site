import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';

// 행사 소식 문자 수신거부 (공개) — 해당 번호의 상시 구독을 전부 해제.
// 번호 존재 여부를 응답으로 노출하지 않는다(개인정보 조회 방지).
export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 503 });
  const body = await req.json().catch(() => ({})) as { phone?: string };
  const phone = String(body.phone ?? '').replace(/\D/g, '');
  if (!/^01\d{8,9}$/.test(phone)) return NextResponse.json({ error: '휴대폰 번호를 확인해 주세요.' }, { status: 400 });

  await db()
    .from('event_alerts')
    .update({ subscribe_all: false, opted_out_at: new Date().toISOString() })
    .eq('phone', phone)
    .eq('subscribe_all', true);

  return NextResponse.json({ ok: true });
}
