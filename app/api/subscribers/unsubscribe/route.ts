import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { normEmail, verifyUnsubToken } from '@/lib/newsletter';
import { siteUrl } from '@/lib/email';

// 이메일 수신거부 — 메일 하단 링크(서명 포함)로 들어오면 구독 명단에서 바로 삭제.
export async function GET(req: NextRequest) {
  const email = normEmail(req.nextUrl.searchParams.get('e'));
  const token = String(req.nextUrl.searchParams.get('t') ?? '');
  const back = (s: string) => NextResponse.redirect(`${siteUrl()}/unsubscribe?email=${s}`, 303);
  if (!email || !verifyUnsubToken(email, token)) return back('invalid');
  if (!supaConfigured()) return back('error');
  const { error } = await db().from('subscribers').delete().eq('email', email);
  return back(error ? 'error' : 'done');
}
