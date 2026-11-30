#!/usr/bin/env node
/**
 * 원주 웰니스클럽 영상 클립 이전 스크립트
 * 사전 조건: brew install ffmpeg
 *
 * 실행: node scripts/migrate-wonju-clips.mjs
 * 완료 후: WellnessContent.tsx 11번째 줄 RECAP_VIDEO_BASE를 아래로 교체
 *   const RECAP_VIDEO_BASE = '/images/events/wonju-2026/recap';
 */
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, statSync, rmSync } from 'fs';
import { join } from 'path';

const SUPABASE_BASE =
  'https://hanvzguytjjmrwbhfoei.supabase.co/storage/v1/object/public/gwaa-videos/events/wonju-2026/recap';
const OUT_DIR = 'public/images/events/wonju-2026/recap';
const TMP_DIR = '/tmp/wonju-clips-dl';

// ffmpeg 확인
if (spawnSync('which', ['ffmpeg']).status !== 0) {
  console.error('ffmpeg를 찾을 수 없습니다. 먼저 설치하세요:\n  brew install ffmpeg');
  process.exit(1);
}

mkdirSync(TMP_DIR, { recursive: true });
mkdirSync(OUT_DIR, { recursive: true });

let totalOrig = 0;
let totalComp = 0;

for (let i = 1; i <= 14; i++) {
  const n = String(i).padStart(2, '0');
  const url = `${SUPABASE_BASE}/clip-${n}.mp4`;
  const tmp = join(TMP_DIR, `clip-${n}-orig.mp4`);
  const out = join(OUT_DIR, `clip-${n}.mp4`);

  if (existsSync(out)) {
    const sz = statSync(out).size;
    console.log(`clip-${n}.mp4  이미 있음 (${(sz / 1024 / 1024).toFixed(1)} MB), 건너뜀`);
    totalComp += sz;
    continue;
  }

  process.stdout.write(`clip-${n}  다운로드 중...`);
  spawnSync('curl', ['-sL', '-o', tmp, url], { stdio: 'inherit' });
  const origSz = statSync(tmp).size;
  totalOrig += origSz;
  process.stdout.write(` ${(origSz / 1024 / 1024).toFixed(1)} MB  →  압축 중...`);

  spawnSync(
    'ffmpeg',
    [
      '-y', '-i', tmp,
      '-vf', 'scale=540:-2',
      '-c:v', 'libx264',
      '-crf', '28',
      '-preset', 'medium',
      '-profile:v', 'main',
      '-level', '3.1',
      '-movflags', '+faststart',
      '-an',
      out,
    ],
    { stdio: 'pipe' },
  );
  const compSz = statSync(out).size;
  totalComp += compSz;
  const pct = Math.round((1 - compSz / origSz) * 100);
  console.log(` ${(compSz / 1024 / 1024).toFixed(1)} MB  (-${pct}%)`);

  rmSync(tmp, { force: true });
}

console.log('');
console.log(`원본 합계: ${(totalOrig / 1024 / 1024).toFixed(1)} MB`);
console.log(`압축 합계: ${(totalComp / 1024 / 1024).toFixed(1)} MB`);
console.log('');
console.log('완료. WellnessContent.tsx 11번째 줄을 아래로 교체 후 빌드+배포:');
console.log("  const RECAP_VIDEO_BASE = '/images/events/wonju-2026/recap';");
