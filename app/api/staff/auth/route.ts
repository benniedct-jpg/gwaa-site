import { NextRequest, NextResponse } from 'next/server';
import { signStaff } from '@/lib/adminAuth';
import { clientIp, lockedMinutes, recordFail } from '@/lib/security/rateLimit';

const COOKIE = 'gwaa_staff';

// 현장 스태프 로그인 — STAFF_CODE로 입장 처리 전용 세션 발급(관리자 권한 아님)
export async function POST(req: NextRequest) {
  const o = req.headers.get('origin');
  let okOrigin = !o; if (o) { try { okOrigin = new URL(o).host === req.headers.get('host'); } catch { okOrigin = false; } }
  if (!okOrigin) return NextResponse.json({ error: '허용되지 않은 요청이에요.' }, { status: 403 });
  const staffCode = process.env.STAFF_CODE;
  if (!staffCode) return NextResponse.json({ error: '스태프 코드가 설정되지 않았어요.' }, { status: 503 });
  const ip = clientIp(req.headers);
  const mins = await lockedMinutes('staff', ip);
  if (mins > 0) return NextResponse.json({ error: `입력 오류가 많아 약 ${mins}분 뒤에 다시 시도해 주세요.` }, { status: 429 });
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  if (typeof code !== 'string' || code.trim() !== staffCode) {
    await recordFail('staff', ip, 10, 15 * 60 * 1000);
    return NextResponse.json({ error: '스태프 코드가 맞지 않아요.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, signStaff(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 60 * 60 * 14 });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 0 });
  return res;
}
