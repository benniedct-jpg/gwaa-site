import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/adminAuth';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { sendMailRaw, siteUrl } from '@/lib/email';
import { CONSENT_SINCE, isQuietHoursKST, unsubToken } from '@/lib/newsletter';

export const maxDuration = 300;

// 행사 소식 이메일 발송 (관리자) — 동의받은 구독자(CONSENT_SINCE 이후)만 대상.
// GET  : 대상 수(동의 구독자 / 동의 이력 없는 예전 구독자)
// POST : { subject, body, testTo? } — testTo가 있으면 그 주소로 1통만
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const linkify = (v: string) => v.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0D7E76">$1</a>');

function html(subject: string, body: string, email: string) {
  const unsub = `${siteUrl()}/api/subscribers/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubToken(email)}`;
  const paras = esc(body).split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;line-height:1.7">${linkify(p).replace(/\n/g, '<br/>')}</p>`).join('');
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f4f6f5;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
<div style="max-width:520px;margin:0 auto;padding:24px">
<div style="background:#0D7E76;border-radius:16px 16px 0 0;padding:22px 24px;color:#fff;font-size:18px;font-weight:800">${esc(subject)}</div>
<div style="background:#fff;padding:24px;color:#111;font-size:15px">${paras}
<p style="margin:18px 0 0"><a href="${siteUrl()}/events" style="display:inline-block;background:#12A79D;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700;font-size:14px">행사 보러 가기</a></p></div>
<div style="padding:16px 8px;color:#6b7280;font-size:12px;line-height:1.7">강원도반려동물협회 · 033-813-0333 · gwaa.or.kr<br/>행사 소식 이메일 수신에 동의하신 분께 보내는 메일이에요. 더 받고 싶지 않으면 <a href="${unsub}" style="color:#6b7280">수신거부</a>를 눌러 주세요.</div>
</div></body></html>`;
}

async function counts() {
  const all = await db().from('subscribers').select('id', { count: 'exact', head: true });
  const ok = await db().from('subscribers').select('id', { count: 'exact', head: true }).gte('created_at', CONSENT_SINCE);
  return { consented: ok.count ?? 0, legacy: (all.count ?? 0) - (ok.count ?? 0) };
}

export async function GET(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  return NextResponse.json(await counts(), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  if (!verifyAdmin(req.cookies.get('gwaa_admin_auth')?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const { subject: rawSubject, body, testTo } = await req.json().catch(() => ({})) as { subject?: string; body?: string; testTo?: string };
  if (!rawSubject?.trim() || !body?.trim()) return NextResponse.json({ error: '제목과 내용을 입력해 주세요.' }, { status: 400 });
  // 광고성 정보 — 제목 앞 (광고) 표기
  const subject = rawSubject.trim().startsWith('(광고)') ? rawSubject.trim() : `(광고) ${rawSubject.trim()}`;

  if (testTo) {
    const to = testTo.trim();
    const r = await sendMailRaw(to, subject, html(subject, body, to));
    return NextResponse.json({ mode: 'test', to, ...r });
  }
  if (isQuietHoursKST()) return NextResponse.json({ error: '밤 9시~아침 8시에는 광고성 소식을 보낼 수 없어요. 아침 8시 이후에 보내 주세요.' }, { status: 400 });

  const { data, error } = await db().from('subscribers').select('email').gte('created_at', CONSENT_SINCE);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const list = Array.from(new Set((data as { email: string }[]).map((r) => String(r.email).trim().toLowerCase()).filter(Boolean)));
  if (!list.length) return NextResponse.json({ error: '동의한 구독자가 없어요.', total: 0 }, { status: 400 });
  let sent = 0; const failed: string[] = [];
  for (const to of list) {
    const r = await sendMailRaw(to, subject, html(subject, body, to));
    if (r.sent) sent++; else failed.push(r.reason || 'fail');
  }
  return NextResponse.json({ mode: 'all', total: list.length, sent, failed: failed.length });
}
