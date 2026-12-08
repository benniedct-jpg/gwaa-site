import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { submitLimit } from '@/lib/security/rateLimit';
import { normEmail } from '@/lib/newsletter';

// 행사 소식 이메일 구독 (공개) — 선택 동의 체크가 있어야만 저장. 같은 주소는 조용히 성공 처리.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 503 });
  const locked = await submitLimit('subscribe', req.headers, 10);
  if (locked > 0) return NextResponse.json({ error: `잠시 후 다시 시도해 주세요. (${locked}분)` }, { status: 429 });

  const body = await req.json().catch(() => ({})) as { email?: string; agree?: boolean };
  const email = normEmail(body.email);
  if (!email || email.length > 200 || !EMAIL_RE.test(email)) return NextResponse.json({ error: '이메일 주소를 확인해 주세요.' }, { status: 400 });
  if (body.agree !== true) return NextResponse.json({ error: '행사 소식 이메일 수신에 동의해 주세요.' }, { status: 400 });

  const { data: dup } = await db().from('subscribers').select('id,created_at').eq('email', email).limit(1);
  if (dup && dup.length) {
    // 동의 전 시절의 구독자가 다시 동의하면 동의 시각을 지금으로 갱신
    await db().from('subscribers').update({ created_at: new Date().toISOString() }).eq('id', (dup[0] as { id: number }).id);
    return NextResponse.json({ ok: true });
  }
  const { error } = await db().from('subscribers').insert({ email, created_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: '저장에 실패했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
