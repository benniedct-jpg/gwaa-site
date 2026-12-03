'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useGWAADB } from '@/hooks/useGWAADB';
import { TravelPlace } from '@/types';
import Eyebrow from '@/components/ui/Eyebrow';
import { fadeUp, staggerContainer } from '@/lib/animations';
import ProposalModal from '@/components/shared/ProposalModal';
import { COURSES } from '@/lib/travelCourses';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const BEBAS = "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif";

// ── 카테고리 ──
const CATEGORIES = [
  { key: '전체',    icon: '🗺️' },
  { key: '카페',    icon: '☕' },
  { key: '식당',    icon: '🍖' },
  { key: '호텔',    icon: '🏨' },
  { key: '캠핑',    icon: '⛺' },
  { key: '공원',    icon: '🌿' },
  { key: '트레킹',  icon: '🥾' },
  { key: '체험',    icon: '🎡' },
  { key: '레일바이크', icon: '🚂' },
];

// ── 지역 ──
const REGIONS = ['전체','춘천','원주','강릉','속초','양양','고성','평창','홍천','인제','삼척','정선','영월'];

const REGION_COLOR: Record<string, string> = {
  춘천: '#3b82f6', 원주: '#F5A524', 강릉: '#06b6d4', 속초: '#12B0A3',
  양양: '#ec4899', 고성: '#2CC7BC', 평창: '#64748b', 홍천: '#84cc16',
  인제: '#8b5cf6', 삼척: '#3b82f6', 정선: '#eab308', 영월: '#f97316',
};

// ── 추천 코스 ── (데이터: lib/travelCourses.ts)

// ── 반려동물 크기 badge ──
function PetBadge({ petInfo }: { petInfo: string }) {
  const has = (k: string) => petInfo.toLowerCase().includes(k);
  return (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {(has('소형') || has('전 견종') || has('모든')) && <span style={{ fontFamily: MONO, fontSize: 11, padding: '2px 6px', borderRadius: 9999, background: '#D6F5F1', color: '#12A79D', fontWeight: 700 }}>소형</span>}
      {(has('중형') || has('전 견종') || has('모든')) && <span style={{ fontFamily: MONO, fontSize: 11, padding: '2px 6px', borderRadius: 9999, background: '#fef3c7', color: '#EF7726', fontWeight: 700 }}>중형</span>}
      {(has('대형') || has('전 견종') || has('모든') || has('체중 제한 없')) && <span style={{ fontFamily: MONO, fontSize: 11, padding: '2px 6px', borderRadius: 9999, background: '#fee2e2', color: '#dc2626', fontWeight: 700 }}>대형</span>}
    </div>
  );
}

export default function TravelContent({ initialData }: { initialData?: TravelPlace[] }) {
  const { data: places, loading } = useGWAADB<TravelPlace>('travelPlaces', initialData);
  const [search,      setSearch]      = useState('');
  const [region,      setRegion]      = useState('전체');
  const [category,    setCategory]    = useState('전체');
  const [partnerOnly, setPartnerOnly] = useState(false);
  const [openCourse,  setOpenCourse]  = useState<string | null>(null);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [isMobile,    setIsMobile]    = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ── shorthand padding ──
  const px = isMobile ? '16px' : '60px';
  const py = isMobile ? '40px' : '72px';

  const filtered = useMemo(() => {
    return places.filter((p) => {
      if (region !== '전체' && p.region !== region) return false;
      const cat = category;
      if (cat !== '전체') {
        const t = (p.type + p.typeLabel).toLowerCase();
        const catMap: Record<string,string[]> = {
          카페: ['카페'], 식당: ['식당','레스토랑','맛집'],
          호텔: ['호텔','리조트','펜션'], 캠핑: ['캠핑','글램핑'],
          공원: ['공원','산책','해변','해수욕'], 트레킹: ['트레킹','등산','둘레'],
          체험: ['체험','동물원','테마'], 레일바이크: ['레일바이크','레일'],
        };
        const keywords = catMap[cat] ?? [cat.toLowerCase()];
        if (!keywords.some((k) => t.includes(k))) return false;
      }
      if (partnerOnly && !p.isPartner) return false;
      if (search) {
        const q = search.toLowerCase();
        const text = `${p.name} ${p.region} ${p.typeLabel} ${p.feature} ${p.address}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [places, region, category, partnerOnly, search]);

  return (
    <>
      {/* ─── STATS ─── */}
      <section style={{ background: '#f9fafb', borderTop: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
          gap: 0,
        }}>
          {[
            { n: `${places.length || 50}+`, label: '등록 장소' },
            { n: '16',   label: '강원도 지역' },
            { n: '5',    label: '추천 코스' },
            { n: '100%', label: '반려동물 동반' },
          ].map(({ n, label }, i) => {
            const isLast = isMobile ? i % 2 === 1 : i === 3;
            const isTop  = isMobile && i < 2;
            return (
              <div key={label} style={{
                padding: isMobile ? '32px 20px' : '44px 0',
                textAlign: 'center',
                borderRight: isLast ? 'none' : '1px solid #e5e7eb',
                borderBottom: isTop ? '1px solid #e5e7eb' : 'none',
              }}>
                <div style={{ fontFamily: BEBAS, fontSize: isMobile ? 'clamp(32px,8vw,44px)' : 'clamp(40px,4.5vw,56px)', color: '#12A79D', lineHeight: 1, letterSpacing: '0.02em', marginBottom: 8 }}>{n}</div>
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', letterSpacing: '0.02em' }}>{label}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── COURSES ─── */}
      <section style={{ padding: `${py} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#f8fafb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 28 }}>
            <Eyebrow text="CURATED COURSES" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 32 : 'clamp(28px,5vw,52px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1, marginBottom: 8 }}>
              추천 반려동물 여행 코스
            </h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6 }}>
              강원도 현지 데이터를 기반으로 엄선한 코스. 반려동물 동반 조건을 모두 검증했습니다.
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
            {COURSES.map((course, i) => {
              const isOpen = openCourse === course.id;
              return (
                <motion.div key={course.id} variants={fadeUp} custom={i * 0.05}>
                  <div
                    style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 16, overflow: 'hidden', cursor: 'pointer' }}
                    onClick={() => setOpenCourse(isOpen ? null : course.id)}
                  >
                    {/* Cover */}
                    <div style={{ position: 'relative', height: 150, background: `url(${course.cover}) center/cover`, overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 30%, rgba(0,0,0,0.65))' }} />
                      <div style={{ position: 'absolute', top: 10, left: 12, display: 'flex', gap: 6 }}>
                        <span style={{ fontFamily: MONO, fontSize: 11, background: course.color, color: '#fff', padding: '3px 8px', borderRadius: 9999, fontWeight: 700, letterSpacing: '0.04em' }}>{course.duration.toUpperCase()}</span>
                        <span style={{ fontFamily: MONO, fontSize: 11, background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '3px 8px', borderRadius: 9999, letterSpacing: '0.04em', backdropFilter: 'blur(4px)' }}>{course.theme}</span>
                      </div>
                      <div style={{ position: 'absolute', bottom: 12, left: 12, right: 12 }}>
                        <h3 style={{ fontFamily: BEBAS, fontSize: 20, color: '#fff', letterSpacing: '0.02em', lineHeight: 1, marginBottom: 2 }}>{course.title}</h3>
                        <p style={{ fontFamily: MONO, fontSize: 12, color: 'rgba(255,255,255,0.9)', letterSpacing: '0.02em' }}>{course.subtitle}</p>
                      </div>
                    </div>

                    {/* Tags + toggle */}
                    <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {course.tags.slice(0, 3).map((t) => (
                          <span key={t} style={{ fontFamily: MONO, fontSize: 11, padding: '2px 7px', borderRadius: 9999, background: '#f3f4f6', color: '#4b5563', letterSpacing: '0.02em' }}>{t}</span>
                        ))}
                      </div>
                      <span style={{ fontSize: 14, color: '#9ca3af', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s', display: 'block' }}>▾</span>
                    </div>

                    {/* Expanded itinerary */}
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          style={{ overflow: 'hidden' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div style={{ padding: '0 16px 16px', borderTop: '1px solid #f0f0f0' }}>
                            {course.days.map((day) => (
                              <div key={day.label} style={{ marginTop: 14 }}>
                                <div style={{ fontFamily: MONO, fontSize: 11, color: course.color, fontWeight: 700, letterSpacing: '0.06em', marginBottom: 10 }}>{day.label}</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                                  {day.stops.map((stop, si) => (
                                    <div key={si} style={{ display: 'flex', gap: 10, paddingBottom: si < day.stops.length - 1 ? 10 : 0, position: 'relative' }}>
                                      {si < day.stops.length - 1 && (
                                        <div style={{ position: 'absolute', left: 15, top: 24, bottom: 0, width: 1, background: '#e5e7eb' }} />
                                      )}
                                      <div style={{ flexShrink: 0, width: 30, height: 30, borderRadius: '50%', background: '#f8fafb', border: '1.5px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, zIndex: 1 }}>{stop.icon}</div>
                                      <div style={{ flex: 1, paddingTop: 3 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2, flexWrap: 'wrap' }}>
                                          <span style={{ fontFamily: MONO, fontSize: 11, color: '#6b7280', letterSpacing: '0.02em' }}>{stop.time}</span>
                                          <span style={{ fontSize: 12, fontWeight: 700, color: '#111' }}>{stop.place}</span>
                                        </div>
                                        <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.6, margin: 0 }}>{stop.tip}</p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* ─── PLACES DATABASE ─── */}
      <section style={{ padding: `${py} ${px} 88px`, background: '#fff' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <Eyebrow text="PET TRAVEL DATABASE" />
              <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 32 : 'clamp(28px,5vw,52px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1, marginBottom: 6 }}>
                강원도 반려동물 여행지
              </h2>
              <p style={{ fontSize: 13, color: '#6b7280' }}>운영시간 · 입장료 · 반려동물 조건을 모두 확인할 수 있습니다.</p>
            </div>
            <button
              onClick={() => setProposalOpen(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0,
                fontFamily: MONO, fontSize: 12.5, fontWeight: 700, color: '#12A79D',
                background: '#EDFAF8', border: '1.5px solid #BFF3EC',
                padding: '9px 16px', borderRadius: 9999, cursor: 'pointer', letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              🐾 우리 매장도 등록하고 싶어요 →
            </button>
          </motion.div>

          {/* Search */}
          <motion.div variants={fadeUp} style={{ marginBottom: 16 }}>
            <div style={{ position: 'relative', maxWidth: 480 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="장소명, 지역, 특징으로 검색..."
                style={{ width: '100%', padding: '11px 14px 11px 38px', borderRadius: 12, border: '1.5px solid #e5e7eb', fontSize: 14, color: '#111', background: '#fafafa', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
              {search && (
                <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 16 }}>✕</button>
              )}
            </div>
          </motion.div>

          {/* Filters */}
          <motion.div variants={fadeUp} style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Region chips — horizontal scroll on mobile */}
            <div style={{
              display: 'flex', gap: 6, flexWrap: isMobile ? 'nowrap' : 'wrap',
              overflowX: isMobile ? 'auto' : 'visible',
              paddingBottom: isMobile ? 4 : 0,
              WebkitOverflowScrolling: 'touch',
              msOverflowStyle: 'none',
            }}>
              {REGIONS.map((r) => (
                <button
                  key={r}
                  onClick={() => setRegion(r)}
                  style={{
                    padding: '6px 12px', borderRadius: 9999, fontSize: 12, fontWeight: 700,
                    cursor: 'pointer', border: '1.5px solid', flexShrink: 0,
                    background: region === r ? (REGION_COLOR[r] || '#12A79D') : 'transparent',
                    color: region === r ? '#fff' : '#6b7280',
                    borderColor: region === r ? (REGION_COLOR[r] || '#12A79D') : '#d1d5db',
                    transition: 'all 0.18s', whiteSpace: 'nowrap',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Category + Partner — horizontal scroll on mobile */}
            <div style={{
              display: 'flex', gap: 6, flexWrap: isMobile ? 'nowrap' : 'wrap', alignItems: 'center',
              overflowX: isMobile ? 'auto' : 'visible',
              paddingBottom: isMobile ? 4 : 0,
              WebkitOverflowScrolling: 'touch',
              msOverflowStyle: 'none',
            }}>
              {CATEGORIES.map(({ key, icon }) => (
                <button
                  key={key}
                  onClick={() => setCategory(key)}
                  style={{
                    padding: '6px 12px', borderRadius: 9999, fontSize: 12, fontWeight: 600,
                    cursor: 'pointer', border: '1.5px solid', flexShrink: 0,
                    background: category === key ? '#111' : 'transparent',
                    color: category === key ? '#fff' : '#6b7280',
                    borderColor: category === key ? '#111' : '#d1d5db',
                    transition: 'all 0.18s', whiteSpace: 'nowrap',
                  }}
                >
                  {icon} {key}
                </button>
              ))}
              <button
                onClick={() => setPartnerOnly(!partnerOnly)}
                style={{
                  padding: '6px 12px', borderRadius: 9999, fontSize: 12, fontWeight: 700,
                  cursor: 'pointer', border: '1.5px solid', flexShrink: 0,
                  background: partnerOnly ? '#fef3c7' : 'transparent',
                  color: partnerOnly ? '#92400e' : '#6b7280',
                  borderColor: partnerOnly ? '#fde68a' : '#d1d5db',
                  transition: 'all 0.18s', whiteSpace: 'nowrap',
                }}
              >
                ⭐ 파트너만
              </button>
            </div>
          </motion.div>

          {/* Result count */}
          <motion.div variants={fadeUp} style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', letterSpacing: '0.02em' }}>
              {filtered.length}곳의 장소
            </span>
            {(region !== '전체' || category !== '전체' || partnerOnly || search) && (
              <button
                onClick={() => { setRegion('전체'); setCategory('전체'); setPartnerOnly(false); setSearch(''); }}
                style={{ fontFamily: MONO, fontSize: 12, color: '#12A79D', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', letterSpacing: '0.02em' }}
              >
                필터 초기화
              </button>
            )}
          </motion.div>

          {/* Cards */}
          {loading ? (
            <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontFamily: MONO, fontSize: 13, color: '#6b7280', letterSpacing: '0.06em' }}>LOADING...</span>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: isMobile ? 14 : 18,
            }}>
              <AnimatePresence mode="popLayout">
                {filtered.map((place, i) => (
                  <motion.div
                    key={place.id ?? i}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.22 }}
                    whileHover={!isMobile ? { y: -4, boxShadow: '0 12px 36px rgba(0,0,0,0.09)' } : undefined}
                    style={{
                      background: '#fff',
                      border: `1.5px solid ${place.isPartner ? '#fde68a' : '#e5e7eb'}`,
                      borderRadius: 16,
                      overflow: 'hidden',
                      transition: 'box-shadow 0.2s',
                    }}
                  >
                    {/* Image */}
                    <div style={{
                      position: 'relative',
                      aspectRatio: isMobile ? '16/9' : '4/3',
                      background: place.imageData
                        ? `url(${place.imageData}) center/cover no-repeat`
                        : 'linear-gradient(135deg,#e8f5e9,#c8e6c9)',
                    }}>
                      <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 5 }}>
                        <span style={{ fontFamily: MONO, fontSize: 11, background: REGION_COLOR[place.region] || '#12A79D', color: '#fff', padding: '3px 7px', borderRadius: 9999, fontWeight: 700, letterSpacing: '0.04em' }}>{place.region}</span>
                        <span style={{ fontFamily: MONO, fontSize: 11, background: 'rgba(0,0,0,0.5)', color: '#fff', padding: '3px 7px', borderRadius: 9999, letterSpacing: '0.02em', backdropFilter: 'blur(4px)' }}>{place.typeLabel || place.type}</span>
                      </div>
                      {place.isPartner && (
                        <div style={{ position: 'absolute', top: 10, right: 10 }}>
                          <span style={{ fontFamily: MONO, fontSize: 11, background: '#fef3c7', color: '#92400e', padding: '3px 7px', borderRadius: 9999, fontWeight: 700, border: '1px solid #fde68a' }}>⭐ PARTNER</span>
                        </div>
                      )}
                      {/* No-image fallback label */}
                      {!place.imageData && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: 36 }}>{place.icon}</span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div style={{ padding: '14px 16px 16px' }}>
                      <h3 style={{ fontSize: 15, fontWeight: 800, color: '#111', lineHeight: 1.2, marginBottom: 4 }}>
                        {place.icon} {place.name}
                      </h3>
                      <p style={{ fontSize: 12, color: '#12A79D', fontWeight: 700, marginBottom: 8, lineHeight: 1.4 }}>{place.feature}</p>

                      {/* Pet conditions */}
                      <div style={{ marginBottom: 8 }}>
                        <PetBadge petInfo={place.petInfo || ''} />
                        {place.petInfo && (
                          <p style={{ fontFamily: MONO, fontSize: 12, color: '#4b5563', marginTop: 4, lineHeight: 1.5 }}>{place.petInfo}</p>
                        )}
                      </div>

                      {/* Hours + Price + Address */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginBottom: 10, paddingTop: 8, borderTop: '1px solid #f3f4f6' }}>
                        {place.hours && (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                            <span style={{ fontFamily: MONO, fontSize: 11, color: '#6b7280', letterSpacing: '0.02em', flexShrink: 0, paddingTop: 1 }}>⏰</span>
                            <span style={{ fontSize: 13, color: '#374151', lineHeight: 1.4 }}>{place.hours}</span>
                          </div>
                        )}
                        {place.price && (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                            <span style={{ fontFamily: MONO, fontSize: 11, color: '#6b7280', letterSpacing: '0.02em', flexShrink: 0, paddingTop: 1 }}>💰</span>
                            <span style={{ fontSize: 13, color: '#374151', lineHeight: 1.4 }}>{place.price}</span>
                          </div>
                        )}
                        {place.address && (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                            <span style={{ fontFamily: MONO, fontSize: 11, color: '#6b7280', letterSpacing: '0.02em', flexShrink: 0, paddingTop: 1 }}>📍</span>
                            <span style={{ fontSize: 13, color: '#374151', lineHeight: 1.4 }}>{place.address}</span>
                          </div>
                        )}
                      </div>

                      {/* Description */}
                      <p style={{
                        fontSize: 12, color: '#6b7280', lineHeight: 1.65, marginBottom: 12,
                        overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                      }}>
                        {place.desc}
                      </p>

                      {/* Map link */}
                      {place.mapUrl && (
                        <a
                          href={place.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            fontFamily: MONO, fontSize: 12, color: '#fff',
                            fontWeight: 700, letterSpacing: '0.06em', textDecoration: 'none',
                            background: '#12A79D', padding: '6px 12px', borderRadius: 8,
                          }}
                        >
                          🗺️ 지도 보기
                        </a>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {filtered.length === 0 && !loading && (
                <div style={{ gridColumn: '1/-1', padding: '60px 0', textAlign: 'center' }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                  <p style={{ fontSize: 14, color: '#6b7280' }}>검색 결과가 없습니다. 다른 키워드나 필터를 시도해보세요.</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </section>

      <ProposalModal kind="travel" open={proposalOpen} onClose={() => setProposalOpen(false)} />
    </>
  );
}
