import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { signSession } from '@/lib/membership/token';
import { paymentAlreadyUsed, validPaymentId } from '@/lib/security/paymentGuard';

// 연회비 멤버십 가입 — PortOne 일반결제 검증 후 회원 생성/활성화 + 세션 발급
// body: { name, phone, email, region, paymentId }
export const MEMBERSHIP_FEE = 120000; // 연회비(원)

export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const b = await req.json().catch(() => ({})) as { name?: string; phone?: string; email?: string; region?: string; paymentId?: string };
  const name = String(b.name ?? '').trim();
  const phone = String(b.phone ?? '').trim();
  const email = String(b.email ?? '').trim();
  const region = String(b.region ?? '').trim();
  const paymentId = String(b.paymentId ?? '').trim();
  if (!name || !phone || !paymentId) return NextResponse.json({ error: '이름·연락처·결제정보를 확인해 주세요.' }, { status: 400 });
  if (!/^01[0-9]-?\d{3,4}-?\d{4}$/.test(phone.replace(/\s/g, ''))) return NextResponse.json({ error: '연락처 형식을 확인해 주세요.' }, { status: 400 });
  if (!validPaymentId(paymentId) || name.length > 40 || email.length > 120 || region.length > 40) return NextResponse.json({ error: '입력 정보를 확인해 주세요.' }, { status: 400 });

  // 이미 활성 회원인지 (같은 결제 재처리 방지 겸)
  // (재전송이라도 가입 때 쓴 전화번호가 같을 때만 세션을 다시 발급 — 결제 번호만 알아서는 남의 세션을 못 받게)
  const dupPay = await db().from('members').select('id,member_no,phone').eq('note', `pay:${paymentId}`).maybeSingle();
  if (dupPay.data && (dupPay.data as { phone?: string }).phone !== phone) {
    return NextResponse.json({ error: '이미 사용된 결제 정보입니다. 문의: 033-813-0333' }, { status: 409 });
  }
  if (dupPay.data) {
    const res = NextResponse.json({ ok: true, already: true, member_no: (dupPay.data as { member_no?: string }).member_no });
    res.cookies.set('gwaa_member', signSession((dupPay.data as { id: number }).id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
    return res;
  }

  // 클래스·입장권 등 다른 용도에 이미 쓰인 결제 번호는 거부
  if (await paymentAlreadyUsed(paymentId)) return NextResponse.json({ error: '이미 사용된 결제 정보입니다. 문의: 033-813-0333' }, { status: 409 });

  // 결제 검증 (PortOne)
  const secret = process.env.PORTONE_API_SECRET;
  if (!secret) return NextResponse.json({ error: '결제 연동 준비 중입니다.' }, { status: 503 });
  const pr = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: `PortOne ${secret}` } });
  const pay = await pr.json();
  if (!pr.ok || pay?.status !== 'PAID') return NextResponse.json({ error: `결제가 확인되지 않았습니다. (상태: ${pay?.status || pr.status})` }, { status: 402 });
  if (Number(pay?.amount?.total) !== MEMBERSHIP_FEE) return NextResponse.json({ error: '결제 금액이 일치하지 않습니다.' }, { status: 400 });

  const now = new Date();
  const expires = new Date(now); expires.setFullYear(expires.getFullYear() + 1);
  const year = now.getFullYear();
  // 회원번호: GWAA-연도-순번
  const cnt = await db().from('members').select('id', { count: 'exact', head: true });
  const seq = String(((cnt.count ?? 0) + 1)).padStart(4, '0');
  const member_no = `GWAA-${year}-${seq}`;

  // 기존 동일 전화 회원이면 갱신(연장), 아니면 신규
  const existing = await db().from('members').select('id,name').eq('phone', phone).maybeSingle();
  // 같은 전화번호의 기존 회원인데 이름이 다르면 자동 연결하지 않는다 —
  // 남의 번호로 결제해 그 회원으로 로그인되는 것 방지. 결제는 이미 됐으므로 협회가 수동 확인.
  const existingName = String((existing.data as { name?: string } | null)?.name ?? '').trim();
  const sameName = (a: string, b: string) => a.replace(/\s/g, '') === b.replace(/\s/g, '');
  if (existing.data && existingName && !sameName(existingName, name)) {
    console.error('[membership/join] 이름 불일치 — 수동 확인 필요', { paymentId });
    await flagJoinIssue(name, phone, `결제번호 ${paymentId} — 같은 연락처의 기존 회원 이름(${existingName})과 달라 자동 등록을 멈췄어요. 본인 확인 후 회원 정보를 수정하세요.`);
    return NextResponse.json({ error: '같은 연락처로 등록된 회원 정보와 이름이 달라 자동 처리하지 못했어요. 결제는 완료되었으니 033-813-0333으로 연락 주시면 바로 처리해 드릴게요.' }, { status: 409 });
  }
  const payload = {
    name, phone, email, region, status: 'active', plan: 'annual',
    joined_at: now.toISOString(), expires_at: expires.toISOString(), note: `pay:${paymentId}`,
  };
  let memberId: number; let mno = member_no;
  if (existing.data) {
    memberId = (existing.data as { id: number }).id;
    await db().from('members').update({ status: 'active', plan: 'annual', expires_at: expires.toISOString(), note: `pay:${paymentId}` }).eq('id', memberId);
    const cur = await db().from('members').select('member_no').eq('id', memberId).single();
    mno = (cur.data as { member_no?: string })?.member_no || member_no;
    if (!mno) { await db().from('members').update({ member_no }).eq('id', memberId); mno = member_no; }
  } else {
    const ins = await db().from('members').insert({ ...payload, member_no }).select('id').single();
    if (ins.error) { console.error('[membership/join]', ins.error.message); await flagJoinIssue(name, phone, `결제번호 ${paymentId} — 회원 등록 중 오류(${ins.error.message}). 결제는 완료됨.`); return NextResponse.json({ error: '가입 처리 중 오류가 발생했어요. 결제는 완료되었으니 033-813-0333으로 연락 주세요.' }, { status: 500 }); }
    memberId = (ins.data as { id: number }).id;
  }

  const res = NextResponse.json({ ok: true, member_no: mno, expires_at: expires.toISOString() });
  res.cookies.set('gwaa_member', signSession(memberId), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return res;
}

// 결제는 됐는데 자동 등록이 멈춘 건 — 관리자 '오늘 할 일'에 뜨도록 제안접수(proposals)에 남긴다.
async function flagJoinIssue(name: string, phone: string, message: string) {
  try {
    await db().from('proposals').insert({ kind: 'system', category: '가입 확인 필요', name, contact: phone, message, created_at: new Date().toISOString() });
  } catch { /* 기록 실패해도 응답은 그대로 */ }
}
