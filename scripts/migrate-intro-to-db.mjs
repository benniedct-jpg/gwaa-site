#!/usr/bin/env node
// 행사 소개 30건(lib/events/intro-copy.json)을 DB description 으로 옮긴다 — "올려" 때 한 번 실행.
// 이후 관리자에서 고친 소개가 바로 사이트에 반영되도록 코드 쪽 덮어쓰기를 없애기 위한 준비.
//   node --env-file=.env.local scripts/migrate-intro-to-db.mjs --dry-run   ← 바뀔 내용만 출력
//   node --env-file=.env.local scripts/migrate-intro-to-db.mjs             ← 실행(먼저 원본 백업 저장)
// 지키는 것: description 한 칸만 바꾼다(다른 칸·행 삭제 없음). 실행 전 두 테이블 전체를 백업. 바꾼 뒤 다시 읽어 일치 확인.
import fs from 'node:fs';
import path from 'node:path';

const DRY = process.argv.includes('--dry-run');
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!U || !K) { console.error('✖ .env.local 의 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다'); process.exit(1); }
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json' };
const intro = JSON.parse(fs.readFileSync('lib/events/intro-copy.json', 'utf8'));
const TABLE = { ev: 'event_cards', arc: 'archive_events' };

const get = async (t) => (await fetch(`${U}/rest/v1/${t}?select=*&order=id`, { headers: H })).json();
const before = { event_cards: await get('event_cards'), archive_events: await get('archive_events') };

if (!DRY) {
  const dir = path.join('..', 'GWAA-DB백업', `intro-migrate-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  for (const [t, rows] of Object.entries(before)) fs.writeFileSync(path.join(dir, `${t}.json`), JSON.stringify(rows, null, 1), { mode: 0o600 });
  console.log(`백업: ${dir}`);
}

let changed = 0, same = 0, missing = 0;
for (const [key, text] of Object.entries(intro)) {
  const [kind, id] = key.split('-');
  const t = TABLE[kind];
  const row = before[t]?.find((r) => String(r.id) === id);
  if (!row) { console.log(`없음  ${key} (DB에 행이 없어 건너뜀)`); missing++; continue; }
  if (row.description === text) { same++; continue; }
  console.log(`${DRY ? '바뀔' : '바꿈'}  ${key}  ${String(row.description).slice(0, 24).replace(/\n/g, ' ')}… → ${text.slice(0, 24)}…`);
  if (!DRY) {
    const r = await fetch(`${U}/rest/v1/${t}?id=eq.${id}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=representation' }, body: JSON.stringify({ description: text }) });
    const [after] = await r.json();
    if (!r.ok || after?.description !== text) { console.error(`✖ ${key} 반영 확인 실패 — 백업으로 되돌리세요`); process.exit(2); }
  }
  changed++;
}
console.log(`${DRY ? '[미리보기] ' : ''}변경 ${changed} · 이미 같음 ${same} · 없음 ${missing}`);
