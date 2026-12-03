import { NextRequest, NextResponse } from 'next/server';
import { dbFindBy } from '@/lib/db/serverDB';
import { signSession } from '@/lib/membership/token';
import { clientIp, lockedMinutes, recordFail, clearFails } from '@/lib/security/rateLimit';

// 회원 로그인 — 전화번호(+이름) 조회 후 세션 발급 (카카오 로그인 연동 시 교체 예정)
export async function POST(req: NextRequest) {
  const { phone, name } = (await req.json()) as { phone?: string; name?: string };
  if (!phone?.trim()) {
    return NextResponse.json({ error: '전화번호를 입력해주세요.' }, { status: 400 });
  }
  if (!name?.trim()) {
    return NextResponse.json({ error: '이름을 입력해주세요.' }, { status: 400 });
  }
  // 같은 IP에서 1시간 내 10회 실패하면 30분 잠금 (이름·전화번호 무작위 대입 방지)
  const ip = clientIp(req.headers);
  const mins = await lockedMinutes('member', ip);
  if (mins > 0) {
    return NextResponse.json({ error: `로그인 시도가 많아 잠시 제한되었어요. 약 ${mins}분 후 다시 시도해주세요.` }, { status: 429 });
  }
  const member = (await dbFindBy('members', 'phone', phone.trim())) as Record<string, unknown> | null;
  // 회원 존재 여부를 구체적으로 노출하지 않음 (열거형 공격 방지)
  if (!member || (member.name && member.name !== name.trim())) {
    await recordFail('member', ip, 10, 30 * 60 * 1000);
    return NextResponse.json({ error: '입력하신 정보와 일치하는 회원을 찾을 수 없어요. 협회로 문의해주세요.' }, { status: 401 });
  }
  await clearFails('member', ip);
  if (member.status !== 'active') {
    return NextResponse.json({ error: '아직 활성 회원이 아니에요. 회비 납부·승인 여부를 협회로 확인해주세요.' }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true, name: member.name, member_no: member.member_no });
  res.cookies.set('gwaa_member', signSession(member.id as number), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
