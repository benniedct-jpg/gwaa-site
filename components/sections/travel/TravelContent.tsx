'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useGWAADB } from '@/hooks/useGWAADB';
import { DEFAULTS } from '@/lib/db/defaults';
import { STORES } from '@/lib/db/stores';
import { COURSES } from '@/lib/travelCourses';
import Eyebrow from '@/components/ui/Eyebrow';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { useIsMobile } from '@/hooks/useIsMobile';
import { safeHref } from '@/lib/utils';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const BEBAS = "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif";

const HOSPITALS = [
  {
    region: '춘천 · 영서 북부',
    name: '강원대 수의과대학 응급의료센터',
    phone: '033-250-8206',
    hours: '월~토 21:00~익일 09:00 · 일 24시간',
    note: null,
    official: true,
  },
  {
    region: '원주 · 영서 남부',
    name: '원주24시스카이동물메디컬센터',
    phone: '033-813-9975',
    hours: '24시간 운영 · 출발 전 전화 필수',
    note: null,
    official: false,
  },
  {
    region: '강릉 · 영동',
    name: '보듬동물병원',
    phone: '033-655-7975',
    hours: '09:00~21:00 · 19시 이후 전화 예약 필수',
    note: '밤 9시 이후는 전화로 가능 여부 확인 — 심야 상주 체계 아님',
    official: false,
  },
];

const REGION_COURSES: Record<string, string[]> = {
  강릉: ['gangneung', 'east-coast'],
  속초: ['sokcho-yangyang', 'east-coast'],
  양양: ['sokcho-yangyang'],
  고성: ['east-coast', 'sokcho-yangyang'],
  삼척: ['east-coast'],
  동해: ['east-coast'],
  평창: ['pyeongchang'],
  춘천: ['chuncheon'],
  가평: ['chuncheon', 'pyeongchang'],
  원주: ['chuncheon'],
};

type EventItem = {
  order: number;
  imageData: string;
  title: string;
  date: string;
  loc: string;
  status: string;
  startDate: string;
  endDate: string;
  benefit?: string;
  ctaText?: string;
  link?: string;
  id?: number;
};

function nearbyCourses(loc: string) {
  const key = Object.keys(REGION_COURSES).find((r) => loc.includes(r));
  const ids = key ? REGION_COURSES[key] : COURSES.slice(0, 3).map((c) => c.id);
  return COURSES.filter((c) => ids.includes(c.id));
}

function CourseCard({ course, isMobile, index }: { course: (typeof COURSES)[number]; isMobile: boolean; index: number }) {
  return (
    <motion.div
      variants={fadeUp}
      custom={index * 0.05}
      style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 16, overflow: 'hidden' }}
    >
      <div style={{ position: 'relative', height: 160, background: `url(${course.cover}) center/cover` }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.65))' }} />
        <div style={{ position: 'absolute', top: 10, left: 12, display: 'flex', gap: 6 }}>
          <span style={{ fontFamily: MONO, fontSize: 11, background: course.color, color: '#fff', padding: '3px 8px', borderRadius: 9999, fontWeight: 700 }}>
            {course.duration.toUpperCase()}
          </span>
          <span style={{ fontFamily: MONO, fontSize: 11, background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '3px 8px', borderRadius: 9999, backdropFilter: 'blur(4px)' }}>
            {course.theme}
          </span>
        </div>
        <div style={{ position: 'absolute', bottom: 12, left: 12 }}>
          <p style={{ fontFamily: BEBAS, fontSize: 18, color: '#fff', letterSpacing: '0.02em', lineHeight: 1 }}>{course.title}</p>
          <p style={{ fontFamily: MONO, fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>{course.subtitle}</p>
        </div>
      </div>
      <div style={{ padding: '12px 16px', display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {course.tags.slice(0, 3).map((t) => (
          <span key={t} style={{ fontFamily: MONO, fontSize: 11, padding: '2px 7px', borderRadius: 9999, background: '#f3f4f6', color: '#4b5563' }}>
            {t}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

function MateshipBanner({ isMobile, px }: { isMobile: boolean; px: string }) {
  return (
    <section style={{ padding: `${isMobile ? '32px' : '48px'} ${px}`, background: '#EDFAF8', borderBottom: '1px solid #BFF3EC' }}>
      <div style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        gap: 16, maxWidth: 800, margin: '0 auto',
      }}>
        <div>
          <p style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, color: '#12A79D', letterSpacing: '0.08em', marginBottom: 6 }}>MATESHIP</p>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#111', marginBottom: 4 }}>
            세인트존스·인터불고·휘닉스파크 — 회원이면 더 든든해요
          </p>
          <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.6 }}>연 120,000원으로 강원 반려 여행을 더 넉넉하게.</p>
        </div>
        <Link
          href="/mateship"
          style={{
            flexShrink: 0, fontFamily: MONO, fontSize: 12, fontWeight: 700,
            color: '#fff', background: '#12A79D',
            padding: '10px 22px', borderRadius: 9999, textDecoration: 'none', whiteSpace: 'nowrap',
          }}
        >
          메이트쉽 알아보기 →
        </Link>
      </div>
    </section>
  );
}

function EventMode({ event, isMobile, px, py }: { event: EventItem; isMobile: boolean; px: string; py: string }) {
  const courses = nearbyCourses(event.loc);

  return (
    <>
      {/* Event Hero */}
      <section style={{ padding: `${py} ${px}`, background: '#f8fafb', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 20 }}>
            <Eyebrow text="NEXT EVENT" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 28 : 'clamp(28px,4vw,44px)', color: '#111', letterSpacing: '0.02em', marginBottom: 6 }}>
              다가오는 행사
            </h2>
          </motion.div>

          <motion.div
            variants={fadeUp}
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
              gap: 0,
              background: '#fff',
              border: '1.5px solid #e5e7eb',
              borderRadius: 20,
              overflow: 'hidden',
            }}
          >
            {/* Image */}
            <div style={{
              position: 'relative',
              aspectRatio: '16/9',
              minHeight: isMobile ? 200 : 280,
              background: event.imageData
                ? `url(${event.imageData}) center/cover`
                : 'linear-gradient(135deg,#EDFAF8,#BFF3EC)',
            }} />

            {/* Info */}
            <div style={{ padding: isMobile ? '24px' : '36px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
              {event.benefit && (
                <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, color: '#12A79D', background: '#EDFAF8', padding: '4px 10px', borderRadius: 9999, alignSelf: 'flex-start', letterSpacing: '0.04em' }}>
                  {event.benefit}
                </span>
              )}
              <h3 style={{ fontFamily: BEBAS, fontSize: isMobile ? 22 : 30, color: '#111', letterSpacing: '0.02em', lineHeight: 1.1 }}>
                {event.title}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <p style={{ fontFamily: MONO, fontSize: 13, color: '#374151' }}>📅 {event.date}</p>
                <p style={{ fontFamily: MONO, fontSize: 13, color: '#374151' }}>📍 {event.loc}</p>
              </div>
              <Link
                href={safeHref(event.link)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontFamily: MONO, fontSize: 12, fontWeight: 700,
                  background: '#12A79D', color: '#fff',
                  padding: '10px 20px', borderRadius: 9999, textDecoration: 'none',
                  alignSelf: 'flex-start', marginTop: 4,
                }}
              >
                {event.ctaText || '자세히 보기'} →
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Nearby Courses */}
      <section style={{ padding: `${py} ${px}`, background: '#fff', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
            <Eyebrow text="NEARBY COURSES" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 28 : 'clamp(28px,4vw,44px)', color: '#111', letterSpacing: '0.02em', marginBottom: 6 }}>
              행사 가는 길 — 근처 반려 여행 코스
            </h2>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {courses.map((course, i) => (
              <CourseCard key={course.id} course={course} isMobile={isMobile} index={i} />
            ))}
          </div>
        </motion.div>
      </section>

      <MateshipBanner isMobile={isMobile} px={px} />
    </>
  );
}

function DefaultMode({ isMobile, px, py }: { isMobile: boolean; px: string; py: string }) {
  return (
    <>
      {/* Emergency Quick Access */}
      <section style={{ padding: `${py} ${px}`, background: '#f8fafb', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
            <Eyebrow text="EMERGENCY" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 28 : 'clamp(28px,4vw,44px)', color: '#111', letterSpacing: '0.02em', marginBottom: 6 }}>
              강원 야간 응급 거점
            </h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6 }}>
              밤 9시 이후 상주 응급이 확인된 곳은 두 곳. 출발 전 반드시 전화 확인.
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 16 }}>
            {HOSPITALS.map((h, i) => (
              <motion.div
                key={h.phone}
                variants={fadeUp}
                custom={i * 0.06}
                style={{
                  background: '#fff',
                  border: `1.5px solid ${h.official ? '#12A79D' : '#e5e7eb'}`,
                  borderRadius: 16,
                  padding: isMobile ? '20px' : '24px',
                }}
              >
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 9999, background: '#EDFAF8', color: '#0D7E76' }}>
                    {h.region}
                  </span>
                  {h.official && (
                    <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 9999, background: '#12A79D', color: '#fff' }}>
                      지자체 협력
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 4, lineHeight: 1.4 }}>{h.name}</p>
                <p style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', marginBottom: h.note ? 6 : 16 }}>🕐 {h.hours}</p>
                {h.note && (
                  <p style={{ fontFamily: MONO, fontSize: 11, color: '#92400e', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8, padding: '6px 10px', marginBottom: 16, lineHeight: 1.6 }}>
                    ⚠️ {h.note}
                  </p>
                )}
                <a
                  href={`tel:${h.phone}`}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '12px 20px', borderRadius: 10,
                    background: h.official ? '#12A79D' : '#fff',
                    border: h.official ? 'none' : '1.5px solid #12A79D',
                    color: h.official ? '#fff' : '#12A79D',
                    fontSize: 15, fontWeight: 800, textDecoration: 'none',
                  }}
                >
                  📞 {h.phone}
                </a>
              </motion.div>
            ))}
          </div>

          <motion.div variants={fadeUp} style={{ marginTop: 16 }}>
            <Link
              href="/emergency"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                fontFamily: MONO, fontSize: 12, fontWeight: 700,
                color: '#12A79D', textDecoration: 'none',
                borderBottom: '1.5px solid #BFF3EC', paddingBottom: 2,
              }}
            >
              전체 응급 가이드 보기 (위험 증상 · 독성 음식 · 응급처치 12종) →
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Travel Courses */}
      <section style={{ padding: `${py} ${px}`, background: '#fff', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
            <Eyebrow text="CURATED COURSES" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 28 : 'clamp(28px,4vw,44px)', color: '#111', letterSpacing: '0.02em', marginBottom: 6 }}>
              강원 반려 여행 코스
            </h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6 }}>협회가 직접 검증한 반려동물 동반 코스.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {COURSES.map((course, i) => (
              <CourseCard key={course.id} course={course} isMobile={isMobile} index={i} />
            ))}
          </div>
        </motion.div>
      </section>

      <MateshipBanner isMobile={isMobile} px={px} />
    </>
  );
}

export default function TravelContent() {
  const { data: eventItems } = useGWAADB<EventItem>(STORES.EVENT, DEFAULTS[STORES.EVENT] as EventItem[]);
  const isMobile = useIsMobile();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = eventItems.find((e) => e.status === 'upcoming' && e.endDate >= today) ?? null;
  const px = isMobile ? '20px' : '60px';
  const py = isMobile ? '48px' : '80px';

  return upcoming
    ? <EventMode event={upcoming} isMobile={isMobile} px={px} py={py} />
    : <DefaultMode isMobile={isMobile} px={px} py={py} />;
}
