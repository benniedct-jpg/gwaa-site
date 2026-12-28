// 무료 회원(프렌즈) 서버 로직 — 카카오 가입·로그인, 세션. 메이트쉽(members)과 테이블·쿠키를 섞지 않는다.
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/bookingsDb';
import { readFriendSession, signFriendSession } from '@/lib/membership/token';
import { cleanSaves, type Friend, type Saves } from '@/lib/friends/shared';

export const FRIEND_COOKIE = 'gwaa_friend';
/** 카카오 인증을 다녀오는 동안 동의·저장값을 들고 있는 서명 쿠키 */
export const PENDING_COOKIE = 'gwaa_friend_pending';
export const PENDING_PATH = '/api/membership/kakao';

export type Pending = {
  state: string;
  /** false면 로그인만 시도한 것 — 새 회원을 만들지 않는다 */
  agreed: boolean;
  marketing: boolean;
  source: string;
  saves: Saves;
};

export const FRIEND_FIELDS =
  'name,pet_name,pet_breed,pet_birth,region,travel_type,saved_courses,saved_vet,marketing_opt_in';

export const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
};

export function friendIdFrom(req: NextRequest): number | null {
  return readFriendSession(req.cookies.get(FRIEND_COOKIE)?.value ?? '');
}

type Row = Friend & { id: number };

/** 카카오 인증을 마친 사용자를 가입 또는 로그인시키고 /friends 로 보낸다 */
export async function finishFriendLogin(
  origin: string,
  pending: Pending,
  kakao: { id: string; phone: string; name: string },
): Promise<NextResponse> {
  const now = new Date().toISOString();
  const find = async () => {
    const { data, error } = await db().from('friends').select(`id,${FRIEND_FIELDS}`).eq('kakao_id', kakao.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data as unknown as Row | null;
  };

  let row = await find();
  let created = false;
  if (!row) {
    if (!pending.agreed) return NextResponse.redirect(`${origin}/friends/join?error=notfound`);
    const { data, error } = await db().from('friends').insert({
      kakao_id: kakao.id,
      phone: kakao.phone,
      name: kakao.name || null,
      ...cleanSaves(pending.saves),
      marketing_opt_in: pending.marketing,
      marketing_at: pending.marketing ? now : null,
      terms_agreed_at: now,
      source: pending.source,
    }).select('id').single();
    if (error && error.code !== '23505') throw new Error(error.message);
    if (data) created = true;
    // 23505: 버튼을 두 번 눌러 동시에 가입된 경우 — 먼저 만들어진 행으로 로그인
    row = created ? ({ id: (data as { id: number }).id } as Row) : await find();
    if (!row) throw new Error('friend row missing');
  }

  if (!created) {
    // 가입 전에 이 휴대폰에 저장해 둔 것을 기존 기록에 합친다
    const before = cleanSaves(row);
    const add = cleanSaves(pending.saves);
    const { error } = await db().from('friends').update({
      travel_type: add.travel_type ?? before.travel_type,
      saved_courses: cleanSaves({ saved_courses: [...before.saved_courses, ...add.saved_courses] }).saved_courses,
      saved_vet: add.saved_vet ?? before.saved_vet,
      last_login_at: now,
      // 이미 회원이어도 동의 화면에서 새로 체크했으면 반영한다(체크하지 않은 것은 철회로 보지 않음)
      ...(pending.agreed && pending.marketing && !row.marketing_opt_in ? { marketing_opt_in: true, marketing_at: now } : {}),
    }).eq('id', row.id);
    if (error) throw new Error(error.message);
  }

  const res = NextResponse.redirect(`${origin}/friends?${created ? 'welcome=1' : 'login=1'}`);
  res.cookies.set(FRIEND_COOKIE, signFriendSession(row.id), { ...cookieBase, path: '/', maxAge: 60 * 60 * 24 * 90 });
  res.cookies.set(PENDING_COOKIE, '', { ...cookieBase, path: PENDING_PATH, maxAge: 0 });
  return res;
}
