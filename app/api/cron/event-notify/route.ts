import { NextRequest, NextResponse } from 'next/server';
import { runEventNotify } from '@/lib/eventNotify';
import { flagSendFailure } from '@/lib/systemAlert';

export const maxDuration = 120;

// 10분마다 — 행사 안내(접수·확정·전날·모집 오픈) 큐 적재·발송. 설계: lib/eventNotify.ts
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json(await runEventNotify());
  } catch (e) {
    console.error('[cron/event-notify]', e);
    await flagSendFailure('행사 안내 자동 발송', '', e instanceof Error ? e.message : String(e));
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
