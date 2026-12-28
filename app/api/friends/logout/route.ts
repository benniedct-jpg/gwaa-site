import { NextResponse } from 'next/server';
import { cookieBase, FRIEND_COOKIE } from '@/lib/friends/server';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(FRIEND_COOKIE, '', { ...cookieBase, path: '/', maxAge: 0 });
  return res;
}
