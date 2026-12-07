#!/usr/bin/env node
// 행사 사진·영상 정리 스크립트 — "폴더째 던지면 규칙대로 정리"
//
// 사용법
//   node scripts/add-event-media.mjs <슬러그> <원본폴더> [--dry-run] [--max-width 1600] [--quality 80]
//   예) node scripts/add-event-media.mjs gapyeong-2026 "/Users/…/멍춘선 사진" --dry-run
//
// 하는 일 (매번 같은 규칙)
//   사진 → public/images/events/<슬러그>/recap/photo-NN.webp
//          (촬영 시각 순, 회전 보정, 가로 최대 1600·세로 최대 2400px, webp q82, 위치정보 등 메타데이터 제거)
//   ※ 상세 페이지 연결: lib/events/records.ts 의 RECAP_SLUG 에 '행사키 → 슬러그'가 있어야 한다(멍춘선 ev-8 → gapyeong-2026 등록됨)
//   영상 → _video_upload/<슬러그>/clip-NN.mp4  (H.264 · 가로 최대 1280 · faststart)
//          + public/images/events/<슬러그>/recap/clip-NN-poster.webp (대표 화면)
//          ※ 2026-12 변경: 영상도 사이트 안(public/images/events/<슬러그>/recap/clip-NN.mp4)에 둔다.
//            Supabase 무료 트래픽(월 5GB) 초과 위험 때문. 세로·가로 모두 긴 변 최대 1280, H.264 CRF 23.
//          아이폰 HDR(HLG·PQ) 영상은 SDR로 톤매핑해 색이 바래지 않게 한다.
//   목록 → lib/events/recap-media.json 에 자동 기록 → 행사 상세 '현장 기록'에 바로 반영(코드 수정 불필요)
//   중복 → 내용이 같은 파일은 한 번만(같은 실행 안 + 이전 실행분). 기록: scripts/media-manifests/<슬러그>.json
//
// 하지 않는 일
//   기존 파일 삭제·덮어쓰기(번호는 항상 이어서 붙임), 배포, 후기 페이지 코드 수정.
//
// 새 라이브러리 없음: sharp(이미 설치됨) + macOS 기본 sips(HEIC 변환) + ffmpeg(있을 때만 영상 처리).

import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.heic', '.heif']);
const VID_EXT = new Set(['.mp4', '.mov', '.m4v']);

// ── 인자 ──────────────────────────────────────────────
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--max-width', '--quality'].includes(args[i - 1])));
const [slug, srcArg] = positional;
const DRY = flag('--dry-run');
const MAX_W = Number(opt('--max-width', 1600));
const QUALITY = Number(opt('--quality', 82));

function die(msg) { console.error(`✖ ${msg}`); process.exit(1); }
if (!slug || !srcArg) die('사용법: node scripts/add-event-media.mjs <슬러그> <원본폴더> [--dry-run]');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) die(`슬러그는 영문 소문자·숫자·하이픈만 씁니다 (예: gapyeong-2026). 입력값: ${slug}`);
const SRC = path.resolve(srcArg);
if (!fs.existsSync(SRC) || !fs.statSync(SRC).isDirectory()) die(`원본 폴더를 찾을 수 없습니다: ${SRC}`);
if (SRC.startsWith(path.join(ROOT, 'public'))) die('원본 폴더가 public 안에 있습니다. 사이트 밖의 원본 폴더를 지정하세요.');
if (!(MAX_W >= 400 && MAX_W <= 4000) || !(QUALITY >= 40 && QUALITY <= 95)) die('--max-width 는 400~4000, --quality 는 40~95 사이로 지정하세요.');

const EVENT_DIR = path.join(ROOT, 'public', 'images', 'events', slug);
const OUT_DIR = path.join(EVENT_DIR, 'recap');
const VIDEO_DIR = OUT_DIR; // 영상도 사이트 안에
const RECAP_JSON = path.join(ROOT, 'lib', 'events', 'recap-media.json');
const MANIFEST = path.join(ROOT, 'scripts', 'media-manifests', `${slug}.json`);
const isNewEvent = !fs.existsSync(EVENT_DIR);

// ── 도구 확인 ─────────────────────────────────────────
const has = (cmd) => spawnSync(cmd, ['-version'], { stdio: 'ignore' }).status === 0 || spawnSync('which', [cmd], { stdio: 'ignore' }).status === 0;
// ffmpeg: PATH → FFMPEG 환경변수 → 파이썬 imageio-ffmpeg 내장 바이너리 순
function findFfmpeg() {
  if (process.env.FFMPEG && fs.existsSync(process.env.FFMPEG)) return process.env.FFMPEG;
  if (has('ffmpeg')) return 'ffmpeg';
  const r = spawnSync('python3', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' });
  const p = (r.stdout || '').trim();
  return r.status === 0 && p && fs.existsSync(p) ? p : null;
}
const FFMPEG = findFfmpeg();
const HAS_FFMPEG = !!FFMPEG;
// 아이폰 HDR 영상 여부(HLG=arib-std-b67, PQ=smpte2084)
function isHdr(p) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', p], { encoding: 'utf8' });
  return /arib-std-b67|smpte2084/.test(r.stderr || '');
}
const HAS_SIPS = process.platform === 'darwin' && spawnSync('which', ['sips'], { stdio: 'ignore' }).status === 0;
let sharp;
try { sharp = (await import('sharp')).default; } catch { die('sharp 를 불러오지 못했습니다. 프로젝트 폴더에서 npm install 후 다시 실행하세요.'); }

// ── 수집 ──────────────────────────────────────────────
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;                 // .DS_Store 등
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}
const md5 = (p) => createHash('md5').update(fs.readFileSync(p)).digest('hex');
const all = walk(SRC);
const images = all.filter((p) => IMG_EXT.has(path.extname(p).toLowerCase()));
const videos = all.filter((p) => VID_EXT.has(path.extname(p).toLowerCase()));
const others = all.length - images.length - videos.length;

// ── 이전 기록(중복 판정용) ────────────────────────────
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { slug, items: [] };
const seen = new Map(manifest.items.map((it) => [it.md5, it.out]));

// 다음 번호: 폴더에 이미 있는 가장 큰 번호 + 1 (기존 파일을 덮어쓰지 않기 위해)
function nextIndex(dir, re) {
  if (!fs.existsSync(dir)) return 1;
  let max = 0;
  for (const f of fs.readdirSync(dir)) { const m = f.match(re); if (m) max = Math.max(max, Number(m[1])); }
  return max + 1;
}
const pad = (n) => String(n).padStart(2, '0');

// 촬영 시각: EXIF(DateTimeOriginal) → 없으면 파일 수정 시각
async function shotTime(p) {
  try {
    const meta = await sharp(p).metadata();
    if (meta.exif) {
      const m = meta.exif.toString('latin1').match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
      if (m) return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`).getTime();
    }
  } catch { /* HEIC 등 sharp 가 못 읽는 형식 */ }
  return fs.statSync(p).mtimeMs;
}

// HEIC/HEIF → 임시 JPEG (macOS sips). 변환 못 하면 null.
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gwaa-media-'));
function heicToJpeg(p) {
  if (!HAS_SIPS) return null;
  const out = path.join(TMP, `${md5(p)}.jpg`);
  const r = spawnSync('sips', ['-s', 'format', 'jpeg', p, '--out', out], { stdio: 'ignore' });
  return r.status === 0 && fs.existsSync(out) ? out : null;
}

const report = { photos: [], clips: [], dup: [], skipped: [], notes: [] };

// ── 사진 ──────────────────────────────────────────────
const photoJobs = [];
const runSeen = new Set();
for (const p of images) {
  const h = md5(p);
  if (seen.has(h)) { report.dup.push(`${path.relative(SRC, p)} → 이미 올라가 있음(${seen.get(h)})`); continue; }
  if (runSeen.has(h)) { report.dup.push(`${path.relative(SRC, p)} → 이번 묶음 안에서 중복`); continue; }
  runSeen.add(h);
  photoJobs.push({ src: p, md5: h, time: await shotTime(p) });
}
photoJobs.sort((a, b) => a.time - b.time || a.src.localeCompare(b.src));

let pi = nextIndex(OUT_DIR, /^photo-(\d+)\.webp$/);
for (const job of photoJobs) {
  const ext = path.extname(job.src).toLowerCase();
  let input = job.src;
  if (ext === '.heic' || ext === '.heif') {
    input = heicToJpeg(job.src);
    if (!input) { report.skipped.push(`${path.relative(SRC, job.src)} → HEIC 변환 불가(맥에서 실행하거나 JPG로 내보내 주세요)`); continue; }
  }
  const name = `photo-${pad(pi)}.webp`;
  const outRel = path.posix.join('/images/events', slug, 'recap', name);
  try {
    const pipeline = sharp(input).rotate().resize({ width: MAX_W, height: Math.round(MAX_W * 1.5), fit: 'inside', withoutEnlargement: true }).webp({ quality: QUALITY });
    if (!DRY) {
      fs.mkdirSync(OUT_DIR, { recursive: true });
      const dest = path.join(OUT_DIR, name);
      if (fs.existsSync(dest)) die(`이미 있는 파일을 덮어쓰려 했습니다: ${dest}`); // 방어 — 번호 계산이 틀린 경우
      const info = await pipeline.toFile(dest);
      report.photos.push({ out: outRel, from: path.relative(SRC, job.src), w: info.width, h: info.height, kb: Math.round(info.size / 1024) });
    } else {
      const meta = await sharp(input).metadata();
      report.photos.push({ out: outRel, from: path.relative(SRC, job.src), w: Math.min(meta.width ?? 0, MAX_W), h: null, kb: null });
    }
    manifest.items.push({ md5: job.md5, out: outRel, from: path.relative(SRC, job.src), at: new Date().toISOString() });
    pi++;
  } catch (e) {
    report.skipped.push(`${path.relative(SRC, job.src)} → 읽을 수 없는 이미지 (${String(e.message || e).slice(0, 60)})`);
  }
}

// ── 영상 ──────────────────────────────────────────────
// 영상 번호는 mp4·포스터 둘 다 보고 정한다(한쪽만 남은 경우에도 겹치지 않게)
let ci = Math.max(nextIndex(OUT_DIR, /^clip-(\d+)-poster\.webp$/), nextIndex(OUT_DIR, /^clip-(\d+)\.mp4$/));
const videoJobs = videos.map((p) => ({ src: p, md5: null, time: fs.statSync(p).mtimeMs })).sort((a, b) => a.time - b.time || a.src.localeCompare(b.src));
for (const job of videoJobs) {
  const rel = path.relative(SRC, job.src);
  if (!HAS_FFMPEG) { report.skipped.push(`${rel} → ffmpeg 가 없어 영상 변환을 건너뜀 (pip3 install imageio-ffmpeg 또는 brew install ffmpeg)`); continue; }
  job.md5 = md5(job.src);
  if (seen.has(job.md5)) { report.dup.push(`${rel} → 이미 올라가 있음(${seen.get(job.md5)})`); continue; }
  if (runSeen.has(job.md5)) { report.dup.push(`${rel} → 이번 묶음 안에서 중복`); continue; }
  runSeen.add(job.md5);
  const base = `clip-${pad(ci)}`;
  const mp4 = path.join(VIDEO_DIR, `${base}.mp4`);
  const posterRel = path.posix.join('/images/events', slug, 'recap', `${base}-poster.webp`);
  if (!DRY) {
    fs.mkdirSync(VIDEO_DIR, { recursive: true });
    fs.mkdirSync(OUT_DIR, { recursive: true });
    if (fs.existsSync(mp4)) die(`이미 있는 파일을 덮어쓰려 했습니다: ${mp4}`);
    try {
      // 카톡·아이폰 HEVC 는 웹에서 재생이 안 되므로 H.264 로 통일. 짝수 해상도, 가로 최대 1280, 스트리밍용 faststart.
      // 긴 변 최대 1280(세로 영상은 높이 기준), 원본보다 키우지 않음. HDR이면 SDR(bt709)로 톤매핑.
      const fit = "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'";
      const hdr = isHdr(job.src);
      const vf = hdr
        ? `zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,${fit}`
        : `${fit},format=yuv420p`;
      execFileSync(FFMPEG, ['-n', '-loglevel', 'error', '-i', job.src,
        '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-profile:v', 'high',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
        '-map_metadata', '-1', '-map_chapters', '-1', // 촬영 위치(GPS)·기기 정보 제거
        '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4], { stdio: ['ignore', 'ignore', 'pipe'] });
      if (hdr) report.notes.push(`${rel} → HDR 영상이라 SDR로 색 보정`);
      const frame = path.join(TMP, `${base}.jpg`);
      execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', '1', '-i', mp4, '-frames:v', '1', frame], { stdio: 'ignore' });
      if (!fs.existsSync(frame)) execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', mp4, '-frames:v', '1', frame], { stdio: 'ignore' }); // 1초 미만 영상
      await sharp(frame).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(path.join(OUT_DIR, `${base}-poster.webp`));
    } catch (e) {
      // 반쯤 만들어진 파일이 남아 다음 번호를 꼬이게 하지 않도록 정리
      for (const p of [mp4, path.join(OUT_DIR, `${base}-poster.webp`)]) fs.rmSync(p, { force: true });
      report.skipped.push(`${rel} → 영상 변환 실패 (${String(e.stderr || e.message || e).slice(0, 80).trim()})`);
      continue;
    }
    const mb = +(fs.statSync(mp4).size / 1048576).toFixed(1);
    if (mb > 40) report.notes.push(`${rel} → ${mb}MB로 큽니다. 1분 이내로 잘라 다시 넣는 걸 권장`);
    report.clips.push({ video: path.relative(ROOT, mp4), poster: posterRel, from: rel, mb });
  } else {
    report.clips.push({ video: path.relative(ROOT, mp4), poster: posterRel, from: rel, mb: null });
  }
  manifest.items.push({ md5: job.md5, out: posterRel, video: path.relative(ROOT, mp4), from: rel, at: new Date().toISOString() });
  ci++;
}

// ── 기록·정리 ─────────────────────────────────────────
if (!DRY && (report.photos.length || report.clips.length)) {
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  // 상세 '현장 기록'용 목록 — 이 행사 슬러그의 사진·영상 전체(번호순)를 다시 적는다
  const num = (f) => Number(f.match(/(\d+)/)?.[1] ?? 0);
  const listed = fs.readdirSync(OUT_DIR).sort((a, b) => num(a) - num(b) || a.localeCompare(b)); // photo-100이 photo-11 앞에 오지 않게
  const recap = fs.existsSync(RECAP_JSON) ? JSON.parse(fs.readFileSync(RECAP_JSON, 'utf8')) : {};
  recap[slug] = {
    photos: listed.filter((f) => /^photo-\d+\.webp$/.test(f)).map((f) => `/images/events/${slug}/recap/${f}`),
    videos: listed.filter((f) => /^clip-\d+\.mp4$/.test(f)).map((f) => ({
      src: `/images/events/${slug}/recap/${f}`,
      poster: `/images/events/${slug}/recap/${f.replace('.mp4', '-poster.webp')}`,
    })),
  };
  fs.writeFileSync(RECAP_JSON, JSON.stringify(recap, null, 2) + '\n');
}
fs.rmSync(TMP, { recursive: true, force: true });

// ── 결과 ──────────────────────────────────────────────
const line = '─'.repeat(56);
console.log(line);
console.log(`${DRY ? '[미리보기 — 아무것도 쓰지 않음] ' : ''}행사 슬러그: ${slug}${isNewEvent ? '  (새 행사 폴더)' : ''}`);
console.log(`원본: ${SRC}`);
console.log(`찾은 파일: 사진 ${images.length} · 영상 ${videos.length} · 기타 ${others}(무시)`);
console.log(line);
console.log(`사진 ${report.photos.length}장 → public/images/events/${slug}/recap/`);
for (const p of report.photos) console.log(`  ${path.basename(p.out)}  ← ${p.from}${p.kb != null ? `  (${p.w}×${p.h}, ${p.kb}KB)` : ''}`);
if (report.clips.length) {
  console.log(`영상 ${report.clips.length}개 → public/images/events/${slug}/recap/`);
  for (const c of report.clips) console.log(`  ${path.basename(c.video)}  ← ${c.from}${c.mb != null ? `  (${c.mb}MB)` : ''}`);
}
if (report.notes.length) { console.log('참고'); for (const n of report.notes) console.log(`  ${n}`); }
if (report.dup.length) { console.log(`중복 ${report.dup.length}건 (건너뜀)`); for (const d of report.dup) console.log(`  ${d}`); }
if (report.skipped.length) { console.log(`처리 못 함 ${report.skipped.length}건`); for (const s of report.skipped) console.log(`  ${s}`); }
console.log(line);
if (report.photos.length) {
  const first = Number(path.basename(report.photos[0].out).match(/(\d+)/)[1]);
  const last = Number(path.basename(report.photos[report.photos.length - 1].out).match(/(\d+)/)[1]);
  console.log(`후기 페이지에 쓸 경로: /images/events/${slug}/recap/photo-${pad(first)}.webp ~ photo-${pad(last)}.webp`);
}
if (DRY) console.log('실제로 반영하려면 --dry-run 을 빼고 다시 실행하세요.');
if (report.skipped.length) process.exitCode = 2;
