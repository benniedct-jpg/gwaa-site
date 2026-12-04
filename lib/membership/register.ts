import { db } from '@/lib/bookingsDb';

// 전화번호 정규화 (카카오 로그인 매칭과 동일 규칙)
export function normPhone(p?: string | null): string {
  let d = (p || '').replace(/[^0-9]/g, '');
  if (d.startsWith('82')) d = '0' + d.slice(2);
  return d;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

// 현재 만료일 이후(또는 오늘)에서 +1개월
export function nextExpiry(currentExpires?: string | null): string {
  const now = new Date();
  const base = currentExpires && new Date(currentExpires) > now ? new Date(currentExpires) : now;
  base.setMonth(base.getMonth() + 1);
  return ymd(base);
}

// 회비 결제 성공 시 members 테이블에 회원 등록/갱신(+1개월). billingKey가 있으면 정기결제용으로 저장.
export async function registerOrExtendMember(opts: {
  name?: string; phone?: string; email?: string; billingKey?: string;
}): Promise<boolean> {
  const phone = normPhone(opts.phone);
  if (!phone) return false;

  const { data: all } = await db().from('members').select('*');
  const members = (all as Record<string, unknown>[]) || [];
  const match = members.find((m) => normPhone(m.phone as string) === phone);

  if (match) {
    // 같은 전화번호의 기존 회원인데 이름이 다르면 덮어쓰지 않는다 (남의 번호로 결제해 회원정보·빌링키를 바꾸고
    // 이름+전화번호 로그인으로 그 회원이 되는 공격 차단, 2026-12-05). 협회가 수동 확인.
    const same = (a: unknown, b: unknown) => String(a ?? '').replace(/\s/g, '') === String(b ?? '').replace(/\s/g, '');
    if (match.name && opts.name && !same(match.name, opts.name)) {
      console.error('[membership/register] 이름 불일치 — 수동 확인 필요', { memberId: match.id });
      return false;
    }
    const patch: Record<string, unknown> = {
      status: 'active',
      name: match.name || opts.name,
      email: opts.email || match.email,
      plan: 'monthly',
      expires_at: nextExpiry(match.expires_at as string),
    };
    if (opts.billingKey) patch.billing_key = opts.billingKey;
    const { error } = await db().from('members').update(patch).eq('id', match.id);
    return !error;
  }

  const year = new Date().getFullYear();
  const memberNo = `GWAA-${year}-${String(members.length + 1).padStart(4, '0')}`;
  const { error } = await db().from('members').insert({
    member_no: memberNo,
    name: opts.name,
    phone,
    email: opts.email,
    status: 'active',
    plan: 'monthly',
    joined_at: ymd(new Date()),
    expires_at: nextExpiry(null),
    order: members.length + 1,
    note: '회비 결제 자동 등록',
    billing_key: opts.billingKey ?? null,
  });
  return !error;
}
