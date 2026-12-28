import { NextRequest, NextResponse } from 'next/server';
import { runHealthChecks } from '@/lib/health';
import { flagSendFailure } from '@/lib/systemAlert';

export const maxDuration = 60;

// 매일 아침 연결 점검 — 문제가 있으면 관리자 '오늘 할 일'에 빨간 줄로 남긴다(메일은 보내지 않음).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const checks = await runHealthChecks();
  const bad = checks.filter((c) => !c.ok);
  for (const c of bad) await flagSendFailure(`${c.label} 연결`, '', `매일 점검: ${c.detail}`);
  return NextResponse.json({ ok: bad.length === 0, bad: bad.map((c) => c.key) });
}
