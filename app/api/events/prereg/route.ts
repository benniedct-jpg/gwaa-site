import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { submitLimit } from '@/lib/security/rateLimit';

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

export async function POST(req: NextRequest) {
  try {
  const waitMin = await submitLimit('prereg', req.headers, 50);
  if (waitMin > 0) return NextResponse.json({ error: `신청이 너무 많아 잠시 제한되었어요. 약 ${waitMin}분 후 다시 시도해 주세요.` }, { status: 429 });
    const body = await req.json();
    const { event_id, name, phone, workshops, count } = body as {
      event_id: number; name: string; phone: string; workshops: string[]; count: string;
    };

    if (!name?.trim() || !phone?.trim() || !workshops?.length) {
      return NextResponse.json({ error: '필수 항목을 입력해 주세요.' }, { status: 400 });
    }
    if (!/^[0-9\-\s]{9,15}$/.test(phone.replace(/\s/g, ''))) {
      return NextResponse.json({ error: '연락처 형식이 올바르지 않습니다.' }, { status: 400 });
    }

    const db = createClient(url, key, { auth: { persistSession: false } });

    const { error } = await db.from('applications').insert({
      name: name.trim(),
      phone: phone.trim(),
      region: '경기 가평',
      course: `[이벤트#${event_id}] ${workshops.join(' / ')}`,
      message: `참여 인원: ${count || '1'}명`,
      created_at: new Date().toISOString(),
    });

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[prereg]', e);
    return NextResponse.json({ error: '저장 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
