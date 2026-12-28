import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured } from '@/lib/bookingsDb';
import { signFriendPending } from '@/lib/membership/token';
import { cleanSaves, FRIENDS_ENABLED } from '@/lib/friends/shared';
import { cookieBase, PENDING_COOKIE, PENDING_PATH, type Pending } from '@/lib/friends/server';

const SOURCES = ['play', 'travel', 'direct'];

// 무료 회원 카카오 가입·로그인 시작 — 동의 내용을 서명 쿠키에 담고 카카오 인증 주소를 돌려준다.
// body: { mode: 'join' | 'login', terms, privacy, age14, marketing, source, saves }
export async function POST(req: NextRequest) {
  if (!FRIENDS_ENABLED) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const restKey = process.env.KAKAO_CLIENT_ID || process.env.KAKAO_REST_KEY;
  if (!restKey || !supaConfigured()) {
    return NextResponse.json({ error: '카카오 가입을 준비하고 있어요. 잠시 후 다시 시도해 주세요.' }, { status: 503 });
  }
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const agreed = b?.mode === 'join';
  if (!b || (!agreed && b.mode !== 'login')) return NextResponse.json({ error: '잘못된 요청이에요.' }, { status: 400 });
  if (agreed && !(b.terms === true && b.privacy === true && b.age14 === true)) {
    return NextResponse.json({ error: '필수 항목에 모두 동의해 주세요.' }, { status: 400 });
  }

  const pending: Pending = {
    state: crypto.randomUUID(),
    agreed,
    marketing: agreed && b.marketing === true,
    source: SOURCES.includes(String(b.source)) ? String(b.source) : 'direct',
    saves: cleanSaves(b.saves),
  };
  // 카카오 개발자 콘솔에 이미 등록된 메이트쉽 콜백 주소를 같이 쓴다(콜백에서 state로 구분)
  const url = new URL('https://kauth.kakao.com/oauth/authorize');
  url.searchParams.set('client_id', restKey);
  url.searchParams.set('redirect_uri', `${new URL(req.url).origin}/api/membership/kakao/callback`);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'phone_number');
  url.searchParams.set('state', pending.state);

  const res = NextResponse.json({ url: url.toString() });
  res.cookies.set(PENDING_COOKIE, signFriendPending(pending), { ...cookieBase, path: PENDING_PATH, maxAge: 600 });
  return res;
}
