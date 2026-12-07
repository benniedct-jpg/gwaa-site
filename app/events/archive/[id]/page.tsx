'use client';

import { useState, useCallback, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useGWAADBItem } from '@/hooks/useGWAADB';
import { STORES } from '@/lib/db/gwaaDB';
import { ArchiveEvent } from '@/types';
import { useIsMobile } from '@/hooks/useIsMobile';
import { dedupeImages } from '@/lib/galleryImages';
import FlowingGallery from '@/components/ui/FlowingGallery';
import { optimizedSrc } from '@/lib/utils';
import { EVENT_META } from '@/lib/events/meta';
import { detailMeta } from '@/lib/events/items';
import { DetailBack, DetailFooter, DetailTags } from '@/components/sections/events/EventBits';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const BEBAS = "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif";

export default function ArchiveDetailPage() {
  const params = useParams();
  const id = Number(params.id);
  const { data: event, loading } = useGWAADBItem<ArchiveEvent>(STORES.ARCHIVE, id);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const isMobile = useIsMobile();
  const px = isMobile ? '20px' : '60px';

  const posterImages: string[] = event?.posters ?? [];
  const allImages: string[] = dedupeImages(
    event
      ? event.images && event.images.length > 0
        ? event.images
        : [event.imageData, event.imageData2]
      : [],
  );
  const lbImages = [...posterImages, ...allImages];

  const closeLightbox = useCallback(() => setLightboxIdx(null), []);
  const lbPrev = useCallback(() => setLightboxIdx(i => (i !== null && i > 0 ? i - 1 : i)), []);
  const lbNext = useCallback(() => setLightboxIdx(i => (i !== null && i < lbImages.length - 1 ? i + 1 : i)), [lbImages.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') lbPrev();
      if (e.key === 'ArrowRight') lbNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, closeLightbox, lbPrev, lbNext]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: MONO, fontSize: 11, color: '#ccc', letterSpacing: '0.2em' }}>LOADING...</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <div style={{ fontFamily: BEBAS, fontSize: 48, color: '#111' }}>행사를 찾을 수 없어요</div>
        <Link href="/events#archive" style={{ padding: '10px 24px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>← 아카이브로</Link>
      </div>
    );
  }

  const meta = detailMeta(`arc-${id}`, event.title, event.loc, event.year);
  const heroImg = EVENT_META[`arc-${id}`]?.cover || allImages[0];
  const hasImages = !!(event.imageData || (event.images && event.images.length > 0) || (event.posters && event.posters.length > 0));
  if (!hasImages) {
    return (
      <div style={{ minHeight: '100vh', background: '#fff' }}>
        <div style={{ padding: isMobile ? '120px 20px 60px' : '160px 60px 80px' }}>
          <Link href="/events#archive" style={{ fontFamily: MONO, fontSize: 10, color: '#999', textDecoration: 'none', letterSpacing: '0.14em' }}>← ARCHIVE</Link>
          <div style={{ marginTop: 40, marginBottom: 16 }}>
            <span style={{ fontFamily: MONO, fontSize: 10, color: '#4FE0D3', letterSpacing: '0.18em' }}>{event.year} · {event.loc}</span>
          </div>
          <div style={{ fontFamily: BEBAS, fontSize: isMobile ? 36 : 56, color: '#111', lineHeight: 1.1, marginBottom: 24 }}>{event.title}</div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '14px 24px', background: '#f9fafb', borderRadius: 8, border: '1px solid #f0f0f0' }}>
            <span style={{ fontSize: 20 }}>🐾</span>
            <span style={{ fontFamily: MONO, fontSize: 11, color: '#aaa', letterSpacing: '0.12em' }}>사진 준비 중입니다</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff' }}>

      {/* ── [1] 공통 머리 — /events/N 과 같은 틀: 사진 + 목록으로 · 분류 · 연도 · 지역 · 행사명 ── */}
      <div className="relative h-[70vh] min-h-[420px] overflow-hidden bg-ink md:h-[64vh]">
        {heroImg && <img src={optimizedSrc(heroImg, 1200)} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent from-30% to-black/80" />
        <div className="absolute top-5 left-4 z-[2] md:left-10">
          <DetailBack />
        </div>
        <div className="absolute inset-x-0 bottom-0 z-[2] px-5 pb-8 md:px-15">
          <DetailTags {...meta} />
          <h1 className="mt-3 max-w-[900px] font-heading text-[clamp(30px,5vw,56px)] leading-[1.1] font-black tracking-[-0.03em] break-keep text-white">
            {event.title}
          </h1>
          {event.subtitle && <p className="mt-2 max-w-[700px] text-base leading-relaxed text-white/80">{event.subtitle}</p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/90">
            {event.date && <span>{event.date}</span>}
            {event.place && <span>{event.place}</span>}
          </div>
        </div>
      </div>

      {/* ── [2.5] Poster / Design ── */}
      {posterImages.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6 }}
          style={{ background: '#f9fafb', padding: `48px ${px}`, borderBottom: '1px solid #f0f0f0' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
            <span style={{ width: 24, height: 1, background: '#12A79D' }} />
            <span style={{ fontFamily: MONO, fontSize: 10, color: '#12A79D', letterSpacing: '0.2em', fontWeight: 700 }}>POSTER · DESIGN</span>
          </div>
          <div style={{
            display: 'flex',
            gap: 20,
            justifyContent: posterImages.length === 1 ? 'center' : 'flex-start',
            flexWrap: 'wrap',
          }}>
            {posterImages.map((src, i) => (
              <motion.img
                key={i}
                src={src}
                alt={`${event.title} 포스터 ${i + 1}`}
                initial={{ opacity: 0, scale: 0.97 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                whileHover={{ scale: 1.02 }}
                onClick={() => setLightboxIdx(i)}
                style={{
                  maxHeight: 'min(80vh, 680px)',
                  maxWidth: '100%',
                  width: 'auto',
                  objectFit: 'contain',
                  borderRadius: 8,
                  boxShadow: '0 8px 40px rgba(0,0,0,0.12)',
                  cursor: 'zoom-in',
                  display: 'block',
                }}
              />
            ))}
          </div>
        </motion.div>
      )}

      {/* ── [3] OVERVIEW + META ── */}
      {(event.desc || event.part || event.organizer || event.place) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6 }}
          style={{ background: '#fff', padding: `56px ${px} 64px` }}
        >
          <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 340px', gap: isMobile ? 40 : 72, alignItems: 'start' }}>

            {/* OVERVIEW */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                <span style={{ width: 24, height: 1, background: '#12A79D' }} />
                <span style={{ fontFamily: BEBAS, fontSize: 22, color: '#12A79D', letterSpacing: '0.16em' }}>OVERVIEW</span>
              </div>
              {event.desc && (
                <p style={{
                  fontSize: 'clamp(15px, 1.6vw, 18px)',
                  color: '#374151',
                  lineHeight: 2.1,
                  letterSpacing: '0.005em',
                  fontWeight: 400,
                  margin: 0,
                  whiteSpace: 'pre-line',
                }}>
                  {event.desc}
                </p>
              )}
            </div>

            {/* META sidebar */}
            <div style={{ borderLeft: isMobile ? 'none' : '2px solid #e5e7eb', borderTop: isMobile ? '2px solid #e5e7eb' : 'none', paddingLeft: isMobile ? 0 : 40, paddingTop: isMobile ? 32 : 6 }}>
              {[
                { key: 'PART', value: event.part },
                { key: 'DATE', value: event.date },
                { key: 'PLACE', value: event.place },
                { key: 'ORGANIZER', value: event.organizer },
              ].filter(({ value }) => !!value).map(({ key, value }) => (
                <div key={key} style={{ marginBottom: 36 }}>
                  <div style={{ fontFamily: MONO, fontSize: 9, color: '#9ca3af', letterSpacing: '0.2em', fontWeight: 400, marginBottom: 8 }}>{key}</div>
                  <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.65, fontWeight: 400, wordBreak: 'keep-all' }}>{value}</div>
                </div>
              ))}
            </div>

          </div>
        </motion.div>
      )}

      {/* ── [4] Gallery — 흐르는 후기 (중복 제거 · 랜덤 믹싱) ── */}
      {allImages.length >= 1 && (
        <>
          <div style={{ background: '#fff', padding: `0 ${px}` }}>
            {allImages.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '28px 0 14px' }}>
                <span style={{ fontFamily: MONO, fontSize: 10, color: '#c4c9d0', letterSpacing: '0.18em' }}>
                  {allImages.length} PHOTOS
                </span>
              </div>
            )}
          </div>
          {allImages.length >= 3 ? (
            /* 흐르는 후기 갤러리 — 여러 열이 반대 방향으로 무한 스크롤 */
            <FlowingGallery images={allImages} seed={id || 1} max={72} />
          ) : (
            <div style={{ background: '#fff', padding: `0 ${px} 80px`, display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {allImages.map((img, i) => (
                <img
                  key={i}
                  src={optimizedSrc(img, 828)}
                  loading="lazy"
                  alt=""
                  onClick={() => setLightboxIdx(posterImages.length + i)}
                  style={{ maxWidth: '100%', maxHeight: 'min(70vh, 560px)', width: 'auto', borderRadius: 8, cursor: 'zoom-in', display: 'block' }}
                />
              ))}
            </div>
          )}
        </>
      )}

      <DetailFooter selfKey={`arc-${id}`} category={meta.category} />

      {/* ── Lightbox ── */}
      <AnimatePresence>
        {lightboxIdx !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeLightbox}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.96)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <motion.img
              key={lightboxIdx}
              src={lbImages[lightboxIdx]}
              alt={event.title}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18 }}
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: '92vw', maxHeight: '88vh', objectFit: 'contain', userSelect: 'none' }}
            />
            <button onClick={closeLightbox} style={{ position: 'absolute', top: 24, right: 24, width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            {lightboxIdx > 0 && (
              <button onClick={e => { e.stopPropagation(); lbPrev(); }} style={{ position: 'absolute', left: 24, top: '50%', transform: 'translateY(-50%)', width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>←</button>
            )}
            {lightboxIdx < lbImages.length - 1 && (
              <button onClick={e => { e.stopPropagation(); lbNext(); }} style={{ position: 'absolute', right: 24, top: '50%', transform: 'translateY(-50%)', width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>→</button>
            )}
            <div style={{ position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '6px 20px', borderRadius: 9999, fontFamily: MONO, letterSpacing: '0.1em' }}>
              {lightboxIdx + 1} / {lbImages.length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
