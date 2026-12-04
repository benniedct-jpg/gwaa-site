import { NextRequest, NextResponse } from 'next/server';
import { dbGet } from '@/lib/db/serverDB';
import { readToken, signQrToken } from '@/lib/membership/token';
import { siteUrl } from '@/lib/email';
import { isMemberValid } from '@/lib/membership/validity';

// 클라이언트가 canvas로 QR을 직접 그릴 수 있도록 URL만 반환
export async function GET(req: NextRequest) {
  const tok = req.cookies.get('gwaa_member')?.value;
  const s = tok ? readToken(tok, 's') : null;
  if (!s || s.expired) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const m = (await dbGet('members', s.memberId)) as Record<string, unknown> | null;
  if (!m || !isMemberValid(m)) return NextResponse.json({ error: 'inactive' }, { status: 403 });

  const qtok = signQrToken(m.id as number, 60);
  const url = `${siteUrl()}/m/${qtok}`;
  return NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } });
}
