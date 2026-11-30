/**
 * public/images/ 하위 모든 JPEG·PNG 를 sharp 로 압축 (in-place).
 * Cloudflare 배포 전 1회 실행: npm run compress
 *
 * - JPEG: quality 80, 최대 2000px 리사이즈
 * - PNG : compressionLevel 9
 * - 50KB 미만 파일 스킵
 */
import { readdirSync, statSync, renameSync } from 'fs';
import { join, extname, basename } from 'path';
import sharp from 'sharp';

const TARGET_DIR = 'public/images';
const MIN_SIZE_BYTES = 50 * 1024;
const MAX_DIMENSION = 2000;
const JPEG_QUALITY = 80;
const PNG_LEVEL = 9;

function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

async function compress(filePath) {
  const ext = extname(filePath).toLowerCase();
  if (!['.jpg', '.jpeg', '.png'].includes(ext)) return null;

  const originalSize = statSync(filePath).size;
  if (originalSize < MIN_SIZE_BYTES) return { skipped: true };

  const tmpPath = filePath + '.tmp';
  try {
    const meta = await sharp(filePath).metadata();
    let pipeline = sharp(filePath).rotate();

    if ((meta.width || 0) > MAX_DIMENSION || (meta.height || 0) > MAX_DIMENSION) {
      pipeline = pipeline.resize(MAX_DIMENSION, MAX_DIMENSION, { fit: 'inside', withoutEnlargement: true });
    }

    if (ext === '.png') {
      await pipeline.png({ compressionLevel: PNG_LEVEL }).toFile(tmpPath);
    } else {
      await pipeline.jpeg({ quality: JPEG_QUALITY, progressive: true, mozjpeg: true }).toFile(tmpPath);
    }

    const newSize = statSync(tmpPath).size;
    if (newSize < originalSize) {
      renameSync(tmpPath, filePath);
      return { saved: originalSize - newSize, originalSize, newSize, name: basename(filePath) };
    } else {
      try { renameSync(tmpPath, tmpPath + '.unused'); } catch {}
      return { skipped: true };
    }
  } catch (err) {
    try { renameSync(tmpPath, filePath); } catch {}
    return { error: err.message, name: basename(filePath) };
  }
}

function fmt(bytes) {
  if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(2) + 'MB';
  return (bytes / 1024).toFixed(1) + 'KB';
}

(async () => {
  console.log(`이미지 압축 시작: ${TARGET_DIR}\n`);
  const files = walk(TARGET_DIR);
  const CONCURRENCY = 8;

  let totalSaved = 0, totalOrig = 0, processed = 0, skipped = 0, errors = 0;

  for (let i = 0; i < files.length; i += CONCURRENCY) {
    const batch = files.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(f => compress(f)));
    for (const r of results) {
      if (!r) continue;
      if (r.skipped) { skipped++; continue; }
      if (r.error) { console.error(`  오류 ${r.name}: ${r.error}`); errors++; continue; }
      processed++;
      totalOrig += r.originalSize;
      totalSaved += r.saved;
      if (r.originalSize > 300 * 1024) {
        const pct = ((r.saved / r.originalSize) * 100).toFixed(1);
        console.log(`  ${r.name}: ${fmt(r.originalSize)} → ${fmt(r.newSize)} (${pct}%↓)`);
      }
    }
    process.stdout.write(`\r진행: ${Math.min(i + CONCURRENCY, files.length)} / ${files.length}`);
  }

  console.log(`\n\n완료: ${processed}개 압축, ${skipped}개 스킵, ${errors}개 오류`);
  if (processed > 0) {
    console.log(`절감: ${fmt(totalSaved)} (원본 ${fmt(totalOrig)} 기준)`);
  }
})();
