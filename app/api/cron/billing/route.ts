import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { nextExpiry } from '@/lib/membership/register';
import { todayKst } from '@/lib/membership/validity';

const MONTHLY = 20000; // 수현 결정(2026-12-07): 월회비 2만원(연회비 12만원이 반값). PG 정기결제 채널 확보 전까지 비활성.

// 매월 자동청구: 만료일이 도래한(빌링키 보유) 활성 회원에게 회비를 정기결제하고 만료일 연장.
// Vercel Cron이 CRON_SECRET을 Authorization: Bearer 로 보냄. (?key= 방식은 비밀값이 주소 로그에 남아 제거, 2026-12-05)
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const bearer = req.headers.get('authorization');
  const authorized = !!secret && bearer === `Bearer ${secret}`;
  if (!authorized) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const pSecret = process.env.PORTONE_API_SECRET;
  if (!pSecret) return NextResponse.json({ ok: true, skipped: 'PORTONE_API_SECRET 미설정' });

  const today = todayKst();
  const { data: due, error } = await db().from('members').select('*')
    .eq('status', 'active').not('billing_key', 'is', null).lte('expires_at', today);
  if (error) { console.error('[cron/billing]', error.message); return NextResponse.json({ error: 'db' }, { status: 500 }); }

  const members = (due as Record<string, unknown>[]) || [];
  let charged = 0, failed = 0;

  for (const m of members) {
    // PortOne V2 paymentId는 영문·숫자만 허용 → m.id의 특수문자(UUID 하이픈 등) 제거
    const paymentId = `gwaamembership${Date.now()}${String(m.id).replace(/[^a-zA-Z0-9]/g, '')}`;
    try {
      const res = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}/billing-key`, {
        method: 'POST',
        headers: { Authorization: `PortOne ${pSecret}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billingKey: m.billing_key,
          orderName: 'GWAA 멤버십 월 회비(정기)',
          amount: { total: MONTHLY },
          currency: 'KRW',
          customer: { name: m.name, phoneNumber: m.phone, email: m.email },
        }),
      });
      if (res.ok) {
        await db().from('payments').insert({
          payment_id: paymentId, kind: 'membership', amount: MONTHLY,
          name: m.name as string, phone: m.phone as string, email: m.email as string,
          status: 'paid', agree_privacy: true, paid_at: new Date().toISOString(),
        });
        await db().from('members').update({ expires_at: nextExpiry(m.expires_at as string) }).eq('id', m.id);
        charged++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  // 만료 자동 처리: 유효기간이 3일 넘게 지난 활성 회원 → '만료'.
  // (정기결제 회원은 청구 실패 시 3일간 위 청구를 다시 시도한 뒤 만료. 회원증은 만료일 다음날부터 이미 '기간 만료'로 표시됨)
  const grace = new Date(Date.now() + 9 * 3600 * 1000 - 3 * 86400000).toISOString().slice(0, 10);
  const { data: expiredRows, error: expErr } = await db().from('members')
    .update({ status: 'expired' }).eq('status', 'active').lt('expires_at', grace).select('id');
  if (expErr) console.error('[cron/billing] expire', expErr.message);

  return NextResponse.json({ ok: true, checked: members.length, charged, failed, expired: expiredRows?.length ?? 0 });
}
