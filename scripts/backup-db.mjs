#!/usr/bin/env node
// GWAA DB 정기 백업 — 모든 테이블을 JSON으로 저장(읽기 전용, DB는 바꾸지 않음).
//   node --env-file=.env.local scripts/backup-db.mjs
// 저장: ../GWAA-DB백업/weekly-YYYYMMDD/ (git 밖, 권한 700/600). 최근 12개만 남기고 오래된 weekly-* 폴더 정리.
// 매주 월요일 09:00 자동 실행: ~/Library/LaunchAgents/kr.gwaa.db-backup.plist (맥이 꺼져 있었으면 켜질 때 실행)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!U || !K) { console.error('✖ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 없음'); process.exit(1); }
const H = { apikey: K, Authorization: `Bearer ${K}` };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'GWAA-DB백업');
const KEEP = 12;

// 테이블 목록은 매번 서버에서 읽는다(새 테이블이 생겨도 자동 포함)
const spec = await (await fetch(`${U}/rest/v1/`, { headers: H })).json();
const tables = Object.keys(spec.paths || {}).map((p) => p.replace(/^\//, '')).filter((t) => t && !t.startsWith('rpc'));
if (!tables.length) { console.error('✖ 테이블 목록을 못 읽음'); process.exit(1); }

const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const dir = path.join(ROOT, `weekly-${stamp}`);
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
const summary = { at: new Date().toISOString(), tables: {} };
for (const t of tables.sort()) {
  const rows = [];
  for (let off = 0; ; off += 1000) {
    const r = await fetch(`${U}/rest/v1/${t}?select=*`, { headers: { ...H, Range: `${off}-${off + 999}`, Prefer: 'count=exact' } });
    if (!r.ok) { console.error(`✖ ${t}: ${r.status}`); process.exit(2); }
    const chunk = await r.json(); rows.push(...chunk);
    const total = r.headers.get('content-range')?.split('/')[1];
    if (chunk.length < 1000) {
      if (total && total !== '*' && Number(total) !== rows.length) { console.error(`✖ ${t}: 행 수 불일치 ${rows.length}/${total}`); process.exit(3); }
      break;
    }
  }
  const data = JSON.stringify(rows, null, 1);
  fs.writeFileSync(path.join(dir, `${t}.json`), data, { mode: 0o600 });
  summary.tables[t] = { rows: rows.length, sha256: createHash('sha256').update(data).digest('hex').slice(0, 16) };
}
fs.writeFileSync(path.join(dir, '_summary.json'), JSON.stringify(summary, null, 1), { mode: 0o600 });

// 오래된 주간 백업 정리(수동 백업 full-*, intro-migrate-* 는 건드리지 않음)
const weeklies = fs.readdirSync(ROOT).filter((d) => /^weekly-\d{8}$/.test(d)).sort();
for (const old of weeklies.slice(0, Math.max(0, weeklies.length - KEEP))) fs.rmSync(path.join(ROOT, old), { recursive: true, force: true });

const n = Object.values(summary.tables).reduce((a, b) => a + b.rows, 0);
console.log(`✓ ${new Date().toLocaleString('ko-KR')} 백업 ${tables.length}개 테이블 ${n}행 → ${dir}`);
