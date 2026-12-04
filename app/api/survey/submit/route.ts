import { NextRequest, NextResponse } from 'next/server';
import { supaConfigured, db } from '@/lib/bookingsDb';
import { submitLimit } from '@/lib/security/rateLimit';

// 만족도조사 제출 (공개)
// 공개 폼 입력 길이 제한 — 비정상적으로 긴 입력(도배·대용량 저장) 차단
const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
export async function POST(req: NextRequest) {
  if (!supaConfigured()) return NextResponse.json({ error: 'Supabase 미설정' }, { status: 503 });

  const waitMin = await submitLimit('survey', req.headers, 200);
  if (waitMin > 0) return NextResponse.json({ error: `제출이 너무 많아 잠시 제한되었어요. 약 ${waitMin}분 후 다시 시도해 주세요.` }, { status: 429 });

  const b = await req.json().catch(() => ({})) as Record<string, unknown>;

  const event_id = Number(b.event_id);
  const overall = Number(b.overall);
  if (!event_id) return NextResponse.json({ error: '행사 정보가 없습니다.' }, { status: 400 });
  if (!(overall >= 1 && overall <= 5)) return NextResponse.json({ error: '전체 만족도를 선택해 주세요.' }, { status: 400 });

  // 설문 오픈된 행사인지 확인
  const ev = await db().from('event_cards').select('survey_open').eq('id', event_id).maybeSingle();
  if (!ev.data) return NextResponse.json({ error: '행사를 찾을 수 없습니다.' }, { status: 404 });
  if (!(ev.data as { survey_open?: boolean }).survey_open) {
    return NextResponse.json({ error: '설문이 마감되었습니다.' }, { status: 409 });
  }

  const clampRating = (v: unknown) => {
    const n = Number(v);
    return n >= 1 && n <= 5 ? n : null;
  };
  const phone = clip(b.phone, 20);
  // 경품 응모(연락처)를 넣었다면 동의 필수
  if (phone && b.privacy_agreed !== true) {
    return NextResponse.json({ error: '경품 응모를 위해 개인정보 수집·이용 동의가 필요합니다.' }, { status: 400 });
  }

  const rec = {
    event_id,
    overall,
    programs: clip(Array.isArray(b.programs) ? (b.programs as unknown[]).map(String).join(', ') : b.programs, 500),
    rating_program: clampRating(b.rating_program),
    rating_booth: clampRating(b.rating_booth),
    rating_facility: clampRating(b.rating_facility),
    rating_safety: clampRating(b.rating_safety),
    rating_checkup: clampRating(b.rating_checkup),
    rating_behavior: clampRating(b.rating_behavior),
    rating_grooming: clampRating(b.rating_grooming),
    usp_points: clip(Array.isArray(b.usp_points) ? (b.usp_points as unknown[]).map(String).join(', ') : b.usp_points, 500),
    usp_text: clip(b.usp_text, 1000),
    revisit: clampRating(b.revisit),
    source: clip(b.source, 100),
    region: clip(b.region, 60),
    pet_with: typeof b.pet_with === 'boolean' ? b.pet_with : null,
    liked: clip(b.liked, 2000),
    improve: clip(b.improve, 2000),
    phone,
    privacy_agreed: b.privacy_agreed === true,
  };
  const ins = await db().from('survey_responses').insert(rec).select('id').single();
  if (ins.error) { console.error('[survey/submit]', ins.error.message); return NextResponse.json({ error: '제출 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 }); }
  return NextResponse.json({ ok: true });
}
