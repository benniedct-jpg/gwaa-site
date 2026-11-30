/**
 * Cloudflare Cron Trigger 핸들러를 OpenNext 빌드 결과물에 주입하는 post-build 스크립트.
 * build:cf npm 스크립트에서 자동 실행됨.
 *
 * 주입된 scheduled() 함수는 wrangler.toml 의 cron 트리거가 발생할 때 호출되어
 * /api/cron/billing 엔드포인트를 내부적으로 호출한다.
 */
import { readFileSync, writeFileSync } from 'fs';

const WORKER_PATH = '.open-next/worker.js';

try {
  const content = readFileSync(WORKER_PATH, 'utf-8');

  if (content.includes('export async function scheduled')) {
    console.log('[patch-cf-worker] scheduled() 이미 존재 — 패치 건너뜀');
    process.exit(0);
  }

  const handler = `

// ─── Cloudflare Cron Trigger handler ───────────────────────────────────────
// wrangler.toml [triggers] crons = ["0 3 * * *"] 에 의해 호출
export async function scheduled(event, env) {
  const baseUrl = env.NEXT_PUBLIC_SITE_URL || 'https://gwaa.or.kr';
  const url = new URL('/api/cron/billing', baseUrl).toString();
  try {
    const res = await fetch(url, {
      headers: { Authorization: \`Bearer \${env.CRON_SECRET}\` },
    });
    const body = await res.text();
    console.log('[cron/billing]', res.status, body.slice(0, 200));
  } catch (err) {
    console.error('[cron/billing] fetch 실패:', err);
  }
}
`;

  writeFileSync(WORKER_PATH, content + handler, 'utf-8');
  console.log('[patch-cf-worker] scheduled() 핸들러 주입 완료 →', WORKER_PATH);
} catch (err) {
  console.error('[patch-cf-worker] 오류:', err.message);
  process.exit(1);
}
