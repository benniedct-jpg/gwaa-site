import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/adminAuth';
import { runHealthChecks } from '@/lib/health';
import { sendMailRaw } from '@/lib/email';

// 관리자 '연결 상태' — GET: 점검 결과(메일 실제 발송 없음) / POST {to}: 그 주소로 테스트 메일 1통
export async function GET(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ checks: await runHealthChecks(), at: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { to } = (await req.json().catch(() => ({}))) as { to?: string };
  const email = String(to ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: '이메일 주소를 확인해 주세요.' }, { status: 400 });
  const r = await sendMailRaw(email, '[테스트] 강원도반려동물협회 메일 연결 확인',
    '<p style="font-family:sans-serif;font-size:15px;line-height:1.7">사이트 메일 연결 점검용 테스트 메일이에요.<br/>보낸 사람이 강원도반려동물협회로 보이면 정상이에요.</p>');
  return NextResponse.json(r, { status: r.sent ? 200 : 502 });
}
