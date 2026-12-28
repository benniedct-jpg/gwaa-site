import { NextRequest, NextResponse } from 'next/server';
import { db, supaConfigured } from '@/lib/bookingsDb';
import { cleanSaves, FRIEND_REGIONS, FRIENDS_ENABLED } from '@/lib/friends/shared';
import { cookieBase, FRIEND_COOKIE, FRIEND_FIELDS, friendIdFrom } from '@/lib/friends/server';

const noStore = { headers: { 'Cache-Control': 'no-store' } };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const RETRY = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';

// 로그인한 무료 회원 본인 기록. 로그인하지 않았으면 friend: null (모든 화면에서 부르므로 오류로 보지 않는다)
export async function GET(req: NextRequest) {
  const id = FRIENDS_ENABLED && supaConfigured() ? friendIdFrom(req) : null;
  if (!id) return NextResponse.json({ friend: null }, noStore);
  const { data, error } = await db().from('friends').select(FRIEND_FIELDS).eq('id', id).maybeSingle();
  if (error) return fail('기록을 불러오지 못했어요.', 500);
  return NextResponse.json({ friend: data }, noStore);
}

const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max) || null;

export async function PATCH(req: NextRequest) {
  const id = FRIENDS_ENABLED ? friendIdFrom(req) : null;
  if (!id) return fail('다시 로그인해 주세요.', 401);
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail('잘못된 요청이에요.', 400);

  // 보낸 항목만 고친다
  const patch: Record<string, unknown> = {};
  const saves = cleanSaves(b);
  for (const k of ['travel_type', 'saved_courses', 'saved_vet'] as const) if (k in b) patch[k] = saves[k];
  if ('pet_name' in b) patch.pet_name = text(b.pet_name, 12);
  if ('pet_breed' in b) patch.pet_breed = text(b.pet_breed, 30);
  if ('region' in b) patch.region = FRIEND_REGIONS.includes(String(b.region)) ? b.region : null;
  if ('pet_birth' in b) {
    const day = String(b.pet_birth ?? '');
    if (day && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)))) return fail('생일을 다시 확인해 주세요.', 400);
    patch.pet_birth = day || null;
  }
  if (typeof b.marketing_opt_in === 'boolean') {
    const { data, error } = await db().from('friends').select('marketing_opt_in').eq('id', id).maybeSingle();
    if (error) return fail(RETRY, 500);
    if (data && data.marketing_opt_in !== b.marketing_opt_in) {
      patch.marketing_opt_in = b.marketing_opt_in;
      patch.marketing_at = new Date().toISOString();
    }
  }
  if (!Object.keys(patch).length) return NextResponse.json({ ok: true });

  const { data, error } = await db().from('friends').update(patch).eq('id', id).select(FRIEND_FIELDS).maybeSingle();
  if (error) return fail(RETRY, 500);
  if (!data) return fail('다시 로그인해 주세요.', 401);
  return NextResponse.json({ ok: true, friend: data }, noStore);
}

// 회원 탈퇴 — 본인 행 하나를 바로 삭제한다
export async function DELETE(req: NextRequest) {
  const id = FRIENDS_ENABLED ? friendIdFrom(req) : null;
  if (!id) return fail('다시 로그인해 주세요.', 401);
  const { error } = await db().from('friends').delete().eq('id', id);
  if (error) return fail('탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.', 500);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(FRIEND_COOKIE, '', { ...cookieBase, path: '/', maxAge: 0 });
  return res;
}
