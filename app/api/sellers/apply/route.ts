import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { sendSellerApplyEmail } from '@/lib/email';
import { clientIp, lockedMinutes, recordFail } from '@/lib/security/rateLimit';

// 공개 폼 입력 길이 제한 — 비정상적으로 긴 입력(도배·대용량 저장) 차단
const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

// 프리마켓 셀러 모집 신청 (공개)
// body: { event_id, brand_name, rep_name, phone, email?, category?, items?, needs_power?, needs_table?, vehicle?, sns?, biz_no?, privacy_agreed }
export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });
  const b = await req.json().catch(() => ({})) as Record<string, unknown>;

  // 같은 IP에서 1시간 내 10건 넘게 접수하면 1시간 제한 — 접수 확인 메일을 임의 주소로 반복 발송시키는 것 방지
  const ip = clientIp(req.headers);
  if (await lockedMinutes('seller-apply', ip) > 0) {
    return NextResponse.json({ error: '신청이 너무 많이 접수되어 잠시 제한되었어요. 잠시 후 다시 시도하거나 033-813-0333으로 문의해 주세요.' }, { status: 429 });
  }

  const event_id = Number(b.event_id);
  const brand_name = clip(b.brand_name, 60);
  const rep_name = clip(b.rep_name, 40);
  const phone = String(b.phone ?? '').trim();
  if (!event_id || !brand_name || !rep_name || !phone) {
    return NextResponse.json({ error: '브랜드명·대표자·연락처를 입력해 주세요.' }, { status: 400 });
  }
  if (b.privacy_agreed !== true) {
    return NextResponse.json({ error: '개인정보 수집·이용 동의가 필요합니다.' }, { status: 400 });
  }
  const join_type = b.join_type === 'fee' ? 'fee' : 'sponsor';
  const sponsor_items = clip(b.sponsor_items, 500);
  if (join_type === 'sponsor' && !sponsor_items) {
    return NextResponse.json({ error: '후원물품 제공을 선택하셨어요. 제공하실 물품·수량을 적어주세요.' }, { status: 400 });
  }
  if (!/^01[0-9]-?\d{3,4}-?\d{4}$/.test(phone.replace(/\s/g, ''))) {
    return NextResponse.json({ error: '연락처 형식을 확인해 주세요. (예: 010-0000-0000)' }, { status: 400 });
  }

  // 모집 오픈된 행사인지 확인
  const ev = await db().from('event_cards').select('id,seller_open,title').eq('id', event_id).maybeSingle();
  if (!ev.data) return NextResponse.json({ error: '행사를 찾을 수 없습니다.' }, { status: 404 });
  if (!(ev.data as { seller_open?: boolean }).seller_open) {
    return NextResponse.json({ error: '현재 셀러 모집이 마감되었습니다.' }, { status: 409 });
  }

  // 중복 신청 방지: 같은 행사 · 같은 연락처 · 반려 아닌 건이 이미 있으면 그대로 반환
  const same = await db().from('event_sellers').select('id')
    .eq('event_id', event_id).eq('phone', phone).neq('status', 'rejected').maybeSingle();
  if (same.data) return NextResponse.json({ ok: true, already: true });

  // 로고 업로드 (선택 · base64 → 스토리지)
  let logo_url = '';
  const logoB64 = typeof b.logo_base64 === 'string' ? b.logo_base64 : '';
  if (logoB64.startsWith('data:image/') && logoB64.length < 4.2 * 1024 * 1024) {
    try {
      const m = logoB64.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
      // SVG는 스크립트 삽입(XSS) 위험이 있어 허용하지 않음 — 래스터 포맷만
      const allowed: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
      const ext = m ? allowed[m[1]] : undefined;
      if (m && ext) {
        const buf = Buffer.from(m[2], 'base64');
        // 매직넘버 검증 — 선언된 MIME과 실제 바이트가 일치해야 업로드
        const sigOk =
          (m[1] === 'image/png' && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
          (m[1] === 'image/jpeg' && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ||
          (m[1] === 'image/webp' && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') ||
          (m[1] === 'image/gif' && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('ascii')));
        if (!sigOk) throw new Error('invalid image bytes');
        const path = `sellers/logo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const up = await db().storage.from('gwaa-images').upload(path, buf, { contentType: m[1], upsert: false });
        if (!up.error) {
          const pub = db().storage.from('gwaa-images').getPublicUrl(path);
          logo_url = pub.data.publicUrl;
        }
      }
    } catch { /* 로고 실패해도 신청은 진행 */ }
  }

  const rec = {
    event_id,
    brand_name,
    rep_name,
    phone,
    email: clip(b.email, 120),
    category: clip(b.category, 60),
    items: clip(b.items, 1000),
    needs_power: b.needs_power === true,
    needs_table: b.needs_table === true,
    vehicle: clip(b.vehicle, 40),
    sns: clip(b.sns, 200),
    biz_no: clip(b.biz_no, 20),
    strengths: clip(b.strengths, 1000),
    logo_url,
    join_type,
    sponsor_items,
    privacy_agreed: true,
    status: 'pending',
  };
  const ins = await db().from('event_sellers').insert(rec).select('id').single();
  if (ins.error) { console.error('[sellers/apply]', ins.error.message); return NextResponse.json({ error: '신청 저장 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 }); }
  await recordFail('seller-apply', ip, 10, 60 * 60 * 1000); // 접수 1건 기록(10건째에 1시간 제한)

  // 접수 확인 메일 (이메일 입력 시 · 실패해도 신청은 성공 처리)
  if (rec.email) {
    try { await sendSellerApplyEmail({ brand_name, email: rec.email, join_type }); } catch { /* noop */ }
  }
  return NextResponse.json({ ok: true, id: (ins.data as { id: number }).id });
}
