'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import Eyebrow from '@/components/ui/Eyebrow';
import { staggerContainer, fadeUp } from '@/lib/animations';
import { useIsMobile } from '@/hooks/useIsMobile';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const BEBAS = "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif";

const TOC_ITEMS = [
  { id: 'agility', label: '어질리티 클럽' },
  { id: 'grades', label: '등급 체계' },
  { id: 'curriculum', label: '12주 커리큘럼' },
  { id: 'instructor', label: '협회 소속 훈련사' },
  { id: 'pricing', label: '회원가' },
  { id: 'more', label: '사전 신청 교육' },
  { id: 'apply', label: '문의·신청' },
];

// 2026-12-07 개편(코덱스 회의 작업기록/codex-교육페이지-회의.md + 수현 확인 사실)
// 확인된 것: 협회 소속 훈련사 염지혜·이력, 어질리티 클럽 정가 월 500,000원 → 회원 300,000원, 협회 공식 수료증, 햅삐 산책크루(원주시·무료).
// 확인 전: OB·자격증·에티켓 운영 여부·가격, 장기 결제 할인, 장소·요일 → '문의'로만 안내.
const PRICE_LIST = 500000;
const PRICE_MEMBER = 300000;
const MEMBERSHIP_FEE = 120000; // 메이트쉽 연회비(확정)
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

const GRADES = [
  {
    num: 'GRADE 01', name: '취미반', en: 'HOBBY CLASS',
    desc: '처음 만나는 어질리티. 낮은 장비부터 천천히 익숙해지면서 즐거움을 발견해요.',
    items: ['기본 핸들링과 장비 적응', '낮은 허들·터널 체험', '보호자와의 교감 중심', '다른 종목 체험 가능'],
    featured: false,
  },
  {
    num: 'GRADE 02', name: '중급반', en: 'INTERMEDIATE',
    desc: '레벨테스트 1단계 통과 후, 본격적인 기술을 익히면서 코스를 연결해 나가요.',
    items: ['다양한 장애물 (허들·터널·타이어)', '방향 전환 핸들링', '클럽 합동 훈련 참여', '노비스 1단계 도전'],
    featured: false,
  },
  {
    num: 'GRADE 03', name: '고급반', en: 'ADVANCED',
    desc: '레벨테스트 2단계 통과 후, 더 다양한 장비와 종합 코스를 완주해 보아요.',
    items: ['고급 장비 (A-프레임·도그워크·시소)', '위브폴 연속 통과', '종합 코스 완주 훈련', '노비스 2단계 대회 출전 대비'],
    featured: true,
  },
  {
    num: 'GRADE 04', name: '대회반', en: 'COMPETITION',
    desc: '레벨테스트 3단계 통과 후, 실전 대회를 향해 기록과 정확도를 다듬어 나가요.',
    items: ['실전 대회 코스 완주 훈련', '기록 단축 집중 트레이닝', '대회 매너·규정 교육', '클럽 대표팀 활동 기회'],
    featured: false,
  },
];

const CURRICULUM_PHASES = [
  { phase: 'PHASE 01 · 1~4주', color: '#12A79D', title: '긍정 인식과 자신감', desc: '허들·터널과 처음 친해지는 시간이에요. 칭찬과 보상으로 "어질리티는 즐겁다"는 느낌을 자연스럽게 익혀요.' },
  { phase: 'PHASE 02 · 5~8주', color: '#2563eb', title: '방향 전환과 호흡 맞추기', desc: '각도가 있는 코스로 방향 전환을 경험하고, 보호자의 신호를 따라가는 핸들링 기본기를 익혀요.' },
  { phase: 'PHASE 03 · 9~12주', color: '#EF7726', title: '실전 코스 완주', desc: '초보 수준 어질리티 코스를 안정적으로 완주해요. 자기만의 속도로 자신 있게 마무리합니다.' },
];

type FormStep = 1 | 2 | 3;

export default function EducationContent() {
  const [activeSection, setActiveSection] = useState('agility');
  const [step, setStep] = useState<FormStep>(1);
  const [course, setCourse] = useState('');
  const [count, setCount] = useState('1명');
  const [note, setNote] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const tocRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const px = isMobile ? '20px' : '60px';
  const py = isMobile ? '56px' : '88px';

  useEffect(() => {
    const sections = TOC_ITEMS.map(({ id }) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const validate1 = () => {
    const e: Record<string, string> = {};
    if (!course) e.course = '교육 과정을 선택해 주세요.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validate2 = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = '이름을 입력해 주세요.';
    if (!/^01[0-9]\d{7,8}$/.test(phone.replace(/-/g, ''))) e.phone = '올바른 전화번호를 입력해 주세요.';
    if (!region) e.region = '지역을 선택해 주세요.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const nextStep = async () => {
    if (step === 1 && !validate1()) return;
    if (step === 2) {
      if (!validate2()) return;
      // 저장에 실패하면 완료 화면으로 넘어가지 않고 이 단계에서 실패를 알린다.
      const FAIL = '접수가 안 됐어요. 다시 해도 안 되면 033-813-0333으로 전화해 주세요.';
      try {
        const res = await fetch('/api/data/applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone,
            email: '',
            course,
            message: `인원: ${count}${note ? ' / 문의: ' + note : ''}`,
            region,
            created_at: new Date().toISOString(),
          }),
        });
        if (!res.ok) {
          const j = res.status === 429 ? await res.json().catch(() => null) as { error?: string } | null : null;
          setErrors({ submit: j?.error || FAIL });
          return;
        }
      } catch {
        setErrors({ submit: FAIL });
        return;
      }
    }
    setStep((s) => (s + 1) as FormStep);
  };

  const prevStep = () => setStep((s) => (s - 1) as FormStep);

  return (
    <>
      {/* 교육 안내 — 유료 회원 교육 vs 지자체 무료 교육 */}
      <section style={{ padding: `${isMobile ? '48px' : '64px'} ${px}`, background: '#fff', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ textAlign: 'center', marginBottom: 28 }}>
            <Eyebrow text="EDUCATION" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px, 4vw, 44px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>
              협회 교육을 <span style={{ color: '#12A79D' }}>안내해요</span>
            </h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, wordBreak: 'keep-all' }}>
              협회 소속 훈련사가 진행하는 어질리티 클럽과, 원주시와 함께 운영하는 무료 산책교육이 있어요.
            </p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 12 : 20, maxWidth: 900, margin: '0 auto' }}>
            {[
              { tag: '회원가 교육', title: '어질리티 클럽', desc: `협회 소속 훈련사와 장애물을 함께 넘는 독스포츠 클럽이에요. 메이트쉽 회원은 월 ${won(PRICE_MEMBER)}(정가 ${won(PRICE_LIST)})이에요.`, cta: '어질리티 클럽 보기 →', onClick: () => scrollTo('agility'), href: undefined as string | undefined, accent: '#12A79D' },
              { tag: '무료 · 원주시', title: '햅삐 산책크루', desc: '원주시와 함께 해마다 1기·2기로 운영하는 반려견 산책교육이에요. 산책 실습과 펫티켓 교육을 함께 진행하고, 지자체 사업이라 무료로 참여해요.', cta: '지난 기수 기록 보기 →', onClick: undefined, href: '/events/7', accent: '#1b6e32' },
            ].map((c) => (
              <motion.div key={c.title} variants={fadeUp} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 16, padding: isMobile ? '22px 18px' : '30px 28px', display: 'flex', flexDirection: 'column' }}>
                <span style={{ alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 9999, background: `color-mix(in srgb, ${c.accent} 12%, white)`, color: c.accent, marginBottom: 12 }}>{c.tag}</span>
                <div style={{ fontSize: isMobile ? 18 : 20, fontWeight: 800, color: '#111', marginBottom: 8 }}>{c.title}</div>
                <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, fontWeight: 400, marginBottom: 18, wordBreak: 'keep-all', flex: 1 }}>{c.desc}</p>
                {c.href ? (
                  <Link href={c.href} style={{ alignSelf: 'flex-start', fontSize: 13, fontWeight: 700, color: c.accent, textDecoration: 'none' }}>{c.cta}</Link>
                ) : (
                  <button onClick={c.onClick} style={{ alignSelf: 'flex-start', fontSize: 13, fontWeight: 700, color: c.accent, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>{c.cta}</button>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* TOC */}
      <nav ref={tocRef} style={{
        position: 'sticky', top: 0, zIndex: 80,
        background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #e5e7eb',
        padding: `0 ${isMobile ? '4px' : '60px'}`,
        display: 'flex', gap: 0, overflowX: 'auto',
        scrollbarWidth: 'none',
      }}>
        {TOC_ITEMS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => scrollTo(id)}
            style={{
              whiteSpace: 'nowrap',
              fontFamily: MONO, fontSize: isMobile ? 9 : 10, letterSpacing: '0.08em',
              fontWeight: 700, color: activeSection === id ? '#12A79D' : '#9ca3af',
              padding: isMobile ? '12px 10px' : '14px 20px',
              background: 'none',
              borderTopWidth: 0, borderRightWidth: 0, borderLeftWidth: 0,
              borderBottomWidth: 2, borderBottomStyle: 'solid',
              borderBottomColor: activeSection === id ? '#12A79D' : 'transparent',
              cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Agility Hero */}
      <section id="agility" style={{
        background: 'linear-gradient(135deg,#EDFAF8 0%,#D6F5F1 50%,#EDFAF8 100%)',
        padding: `${py} ${px}`, position: 'relative', overflow: 'hidden',
        borderBottom: '1px solid #e5e7eb',
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'radial-gradient(circle, rgba(18,167,157,.10) 1px, transparent 1px)',
          backgroundSize: '28px 28px', pointerEvents: 'none',
        }} />
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 32 : 64, alignItems: 'center', position: 'relative' }}>
            <motion.div variants={fadeUp}>
              <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.06em', color: '#12A79D', marginBottom: 12 }}>DOGSPORTS · AGILITY CLUB</div>
              <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(36px,5vw,64px)', color: '#111', lineHeight: 0.95, letterSpacing: '0.02em', marginBottom: 16 }}>
                반려견과 함께<br />달리는 <span style={{ color: '#12A79D' }}>클럽</span>
              </h2>
              <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, marginBottom: 24 }}>
                보호자와 반려견이 한 팀이 되어 허들·터널 같은 장애물을 함께 넘는 <strong style={{ color: '#12A79D' }}>독스포츠</strong>예요.{' '}
                <strong style={{ color: '#111' }}>100% 칭찬 위주 훈련</strong>으로, 처음이어도 부담 없이 시작할 수 있어요.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
                {['클럽형 월결제', '4단계 등급', '2개월 레벨테스트', '100% 긍정 강화'].map((t) => (
                  <span key={t} style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.04em', padding: '6px 12px', borderRadius: 9999, border: '1px solid rgba(18,167,157,0.3)', color: '#12A79D', background: 'rgba(255,255,255,0.6)' }}>{t}</span>
                ))}
              </div>
              <button onClick={() => scrollTo('apply')} style={{ padding: '12px 24px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' }}>클럽 가입 신청 →</button>
            </motion.div>

            {!isMobile && (
              <motion.div variants={fadeUp} custom={0.1}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 1, background: '#e5e7eb', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
                  {[{ num: '4', label: 'GRADE LEVELS' }, { num: '2mo', label: 'LEVEL TEST' }, { num: '연 1~2', label: 'COMPETITIONS' }].map(({ num, label }) => (
                    <div key={label} style={{ background: '#fff', padding: '24px 20px', textAlign: 'center' }}>
                      <div style={{ fontFamily: BEBAS, fontSize: 32, color: '#12A79D', lineHeight: 1, marginBottom: 6 }}>{num}</div>
                      <div style={{ fontSize: 12, color: '#6b7280', fontFamily: MONO, letterSpacing: '0.02em' }}>{label}</div>
                    </div>
                  ))}
                </div>
                <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 24 }}>
                  <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: '0.04em', color: '#12A79D', marginBottom: 12 }}>WHY AGILITY?</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {['💪 체력과 균형감이 좋아져요', '🤝 보호자와 더 가까워져요', '🧠 문제 행동이 줄어들어요', '⭐ 자신감이 자라요'].map((t) => (
                      <div key={t} style={{ fontSize: 13, color: '#374151', fontWeight: 400, lineHeight: 1.6, padding: 10, background: '#f8fafb', borderRadius: 8 }}>{t}</div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </section>

      {/* Grade System */}
      <section id="grades" style={{ padding: `${py} ${px}`, background: '#fff', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 32 }}>
            <Eyebrow text="GRADE SYSTEM" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px,4vw,48px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>4단계 등급 체계</h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, maxWidth: 560 }}>처음부터 끝까지, 반려견의 속도에 맞춰 4단계로 천천히 성장해요. <strong>2개월마다 레벨테스트</strong>로 다음 단계에 도전할 수 있어요.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: isMobile ? 10 : 16 }}>
            {GRADES.map((g, i) => (
              <motion.div
                key={g.num}
                variants={fadeUp}
                custom={i * 0.07}
                whileHover={!isMobile ? { y: -4, borderColor: '#12A79D' } : undefined}
                style={{
                  border: `1.5px solid ${g.featured ? '#12A79D' : '#e5e7eb'}`,
                  borderRadius: 12, padding: isMobile ? '18px 14px' : '28px 24px', position: 'relative',
                  background: g.featured ? '#EDFAF8' : '#fff',
                }}
              >
                {g.featured && (
                  <div style={{ position: 'absolute', top: -1, right: 12, fontFamily: MONO, fontSize: 11, letterSpacing: '0.04em', background: '#12A79D', color: '#fff', padding: '4px 8px', borderRadius: '0 0 8px 8px' }}>POPULAR</div>
                )}
                <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: '0.04em', color: '#6b7280', marginBottom: 6 }}>{g.num}</div>
                <div style={{ fontFamily: BEBAS, fontSize: isMobile ? 18 : 22, color: '#111', marginBottom: 2 }}>{g.name}</div>
                <div style={{ fontFamily: MONO, fontSize: 11, color: '#12A79D', letterSpacing: '0.04em', marginBottom: 10 }}>{g.en}</div>
                <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.6, fontWeight: 400, marginBottom: 12 }}>{g.desc}</p>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {g.items.map((item) => (
                    <li key={item} style={{ fontSize: 12, color: '#374151', paddingLeft: 12, position: 'relative', lineHeight: 1.5, fontWeight: 400 }}>
                      <span style={{ position: 'absolute', left: 0, color: '#12A79D', fontWeight: 700 }}>·</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* 12-Week Curriculum */}
      <section id="curriculum" style={{ padding: `${py} ${px}`, background: '#f8fafb', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 32 }}>
            <Eyebrow text="12-WEEK PROGRAM" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px,4vw,48px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>취미반은 이렇게 진행돼요</h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, maxWidth: 560 }}>주 1회, 3개월 과정. 긍정 인식부터 실전 코스 완주까지 천천히 함께 성장해요.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: isMobile ? 12 : 20, maxWidth: 1100, margin: '0 auto' }}>
            {CURRICULUM_PHASES.map((p, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                custom={i * 0.08}
                whileHover={!isMobile ? { y: -4, boxShadow: '0 12px 36px rgba(0,0,0,0.1)' } : undefined}
                style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: isMobile ? '20px 18px' : '28px 24px', textAlign: isMobile ? 'left' : 'center' }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.06em', color: p.color, marginBottom: 8 }}>{p.phase}</div>
                <div style={{ fontSize: isMobile ? 15 : 18, fontWeight: 700, color: '#111', marginBottom: 8 }}>{p.title}</div>
                <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, margin: 0 }}>{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Instructor */}
      <section id="instructor" style={{ padding: `${py} ${px}`, background: '#f8fafb', position: 'relative', overflow: 'hidden', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(18,167,157,.05) 1px, transparent 1px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 36 }}>
            <Eyebrow text="INSTRUCTOR" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px,4vw,48px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>협회 소속 훈련사</h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, maxWidth: 560, wordBreak: 'keep-all' }}>염지혜 훈련사는 WISE DOG SCHOOL을 운영하며 협회 교육과 활동을 함께하고 있어요.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '280px 1fr', gap: isMobile ? 20 : 64, alignItems: 'start', position: 'relative' }}>
            <motion.div variants={fadeUp} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 20, padding: isMobile ? '24px 20px' : '32px 28px', textAlign: 'center' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#EDFAF8', border: '2px solid rgba(18,167,157,0.3)', margin: '0 auto 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>🏆</div>
              <div style={{ fontFamily: BEBAS, fontSize: 24, color: '#111', marginBottom: 4 }}>염지혜</div>
              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 14, fontWeight: 400 }}>협회 소속 훈련사 · WISE DOG SCHOOL 대표</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {['KKC 1급 공인 훈련사', '어질리티 국가대표 (3년 연속)', '세계대회 팀 리더'].map((b) => (
                  <div key={b} style={{ fontSize: 11, padding: '7px 12px', borderRadius: 9999, background: '#EDFAF8', border: '1px solid rgba(18,167,157,0.3)', color: '#12A79D' }}>{b}</div>
                ))}
              </div>
            </motion.div>
            <motion.div variants={fadeUp} custom={0.1} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { tag: 'CREDENTIAL 01', title: '9년차 KKC 1급 공인 훈련사', items: ['WISE DOG SCHOOL 대표 / IGP 3 타이틀 보유', '한국애견협회 1급 훈련사 및 복종 심사위원', '오산대학교 & 건국대학교 동물 보건행동/훈련학 교수'] },
                { tag: 'CREDENTIAL 02', title: '어질리티 국가대표 (3년 연속)', items: ['IFCS: 2024~2026 WAC 어질리티 한국 국가대표', 'WUSV: 2024~2026 월드 챔피언십 한국 대표 선발전 출전', 'IGP 아시아 D-1 2등 수상'] },
                { tag: 'CREDENTIAL 03', title: '세계대회 대한민국 팀 리더', items: ['2024~2026 IFCS 어질리티 세계대회 팀 리더', '2024 WUSV IGP 부리더 역임'] },
              ].map((c) => (
                <div key={c.tag} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: isMobile ? '18px 16px' : 24 }}>
                  <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: '0.06em', color: '#12A79D', marginBottom: 6 }}>{c.tag}</div>
                  <div style={{ fontSize: isMobile ? 15 : 17, fontWeight: 700, color: '#111', marginBottom: 10 }}>{c.title}</div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {c.items.map((item) => (
                      <li key={item} style={{ fontSize: 13, color: '#374151', fontWeight: 400, lineHeight: 1.5, paddingLeft: 14, position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 0, color: '#12A79D', fontWeight: 700 }}>·</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Pricing — 정가·회원가 + 연회비 계산 */}
      <section id="pricing" style={{ padding: `${py} ${px}`, background: '#f8fafb', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 32 }}>
            <Eyebrow text="PRICING" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px,4vw,48px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>어질리티 클럽 회원가</h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, maxWidth: 560, wordBreak: 'keep-all' }}>메이트쉽 회원은 어질리티 클럽을 월 {won(PRICE_MEMBER)}에 이용할 수 있어요. 다른 교육의 회원가는 문의해 주세요.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 16 : 24, maxWidth: 900, margin: '0 auto' }}>
            {/* Monthly */}
            <motion.div variants={fadeUp} style={{ background: '#fff', border: '1.5px solid #12A79D', borderRadius: 20, padding: isMobile ? '28px 22px' : '40px 36px', position: 'relative' }}>
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', letterSpacing: '0.04em', marginBottom: 10 }}>MONTHLY · 월 수강료</div>
              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>정가 월 {won(PRICE_LIST)}</div>
              <div style={{ fontFamily: BEBAS, fontSize: isMobile ? 38 : 48, color: '#111', lineHeight: 1, marginBottom: 2 }}>{PRICE_MEMBER.toLocaleString('ko-KR')}<span style={{ fontSize: 18, color: '#6b7280' }}>원/월</span></div>
              <div style={{ fontSize: 13, color: '#0b5e58', fontWeight: 700, marginBottom: 20 }}>메이트쉽 회원가</div>
              <hr style={{ border: 'none', borderTop: '1px solid #e5e7eb', margin: '16px 0' }} />
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
                {['주간 정기 훈련', '훈련사와 1:1 목표 설정', '매 수업 후 진도 기록', '레벨테스트 참가', '과정 수료 시 협회 공식 수료증 발급'].map((item) => (
                  <li key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#374151', fontWeight: 400 }}>
                    <span style={{ color: '#12A79D', fontWeight: 700, flexShrink: 0 }}>✓</span>{item}
                  </li>
                ))}
              </ul>
              <button onClick={() => scrollTo('apply')} style={{ display: 'block', width: '100%', padding: '12px 18px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', border: 'none', textAlign: 'center' }}>회원가로 어질리티 문의하기 →</button>
            </motion.div>
            {/* 연회비 계산 */}
            <motion.div variants={fadeUp} custom={0.08} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 20, padding: isMobile ? '28px 22px' : '40px 36px' }}>
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', letterSpacing: '0.04em', marginBottom: 10 }}>MATESHIP · 회원 가입 계산</div>
              <div style={{ fontSize: isMobile ? 18 : 20, fontWeight: 800, color: '#111', marginBottom: 18, wordBreak: 'keep-all' }}>어질리티 클럽, 회원이면 매달 {won(PRICE_LIST - PRICE_MEMBER)} 아껴요</div>
              <dl style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: 0 }}>
                {[
                  { k: '어질리티 정가', v: `월 ${won(PRICE_LIST)}` },
                  { k: '메이트쉽 회원가', v: `월 ${won(PRICE_MEMBER)}` },
                  { k: '한 달 차이', v: won(PRICE_LIST - PRICE_MEMBER), strong: true },
                  { k: '메이트쉽 연회비', v: won(MEMBERSHIP_FEE) },
                ].map((r) => (
                  <div key={r.k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 10, borderBottom: '1px solid #f1f3f5', fontSize: 14 }}>
                    <dt style={{ color: '#6b7280' }}>{r.k}</dt>
                    <dd style={{ margin: 0, fontWeight: r.strong ? 800 : 600, color: r.strong ? '#0b5e58' : '#111', fontVariantNumeric: 'tabular-nums' }}>{r.v}</dd>
                  </div>
                ))}
              </dl>
              <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.6, margin: '14px 0 18px', wordBreak: 'keep-all' }}>회원가는 가입 즉시 적용돼요. 연회비 {won(MEMBERSHIP_FEE)}은 첫 달 할인 {won(PRICE_LIST - PRICE_MEMBER)}만으로 돌려받고도 {won(PRICE_LIST - PRICE_MEMBER - MEMBERSHIP_FEE)}이 남아요. 메이트쉽은 호텔·리조트·사료 제휴 혜택도 함께 받을 수 있어요.</p>
              <Link href="/mateship" style={{ display: 'block', padding: '12px 18px', borderRadius: 9999, border: '1.5px solid #12A79D', color: '#12A79D', fontSize: 13, fontWeight: 700, textDecoration: 'none', textAlign: 'center' }}>메이트쉽 가입 안내 보기 →</Link>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 그 외 교육 — 정원이 차면 개강(사전 신청) */}
      <section id="more" style={{ padding: `${py} ${px}`, background: '#fff', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 28 }}>
            <Eyebrow text="MORE" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px,4vw,48px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>그 외 교육 · 사전 신청</h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, maxWidth: 560, wordBreak: 'keep-all' }}>아래 교육은 신청을 먼저 받고, 정원이 차면 개강해요. 개강이 정해지면 신청하신 분께 일정을 안내해 드려요.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2,1fr)', gap: isMobile ? 12 : 16, maxWidth: 900, margin: '0 auto' }}>
            {[
              { title: '오비디언스(복종) 훈련', desc: '앉아·기다려·이리와 같은 기초 복종부터 사회화, 짖음·당김 같은 문제행동까지 보호자와 함께 연습하는 훈련이에요.' },
              { title: '반려동물행동지도사 자격 준비', desc: '반려동물행동지도사 자격 시험을 준비하는 분을 위한 이론·실기 과정이에요.' },
            ].map((c, i) => (
              <motion.div key={c.title} variants={fadeUp} custom={i * 0.06} style={{ border: '1.5px solid #e5e7eb', borderRadius: 12, padding: isMobile ? '18px 16px' : 24, display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#111', marginBottom: 6 }}>{c.title}</div>
                <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.65, fontWeight: 400, marginBottom: 14, wordBreak: 'keep-all', flex: 1 }}>{c.desc}</p>
                <button onClick={() => scrollTo('apply')} style={{ alignSelf: 'flex-start', fontSize: 12, fontWeight: 700, color: '#12A79D', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>사전 신청하기 →</button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Apply Section */}
      <section id="apply" style={{ padding: `${py} ${px}`, background: '#f8fafb', borderBottom: '1px solid #e5e7eb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 36 }}>
            <Eyebrow text="HOW TO APPLY" />
            <h2 style={{ fontFamily: BEBAS, fontSize: 'clamp(28px,4vw,48px)', color: '#111', letterSpacing: '0.02em', marginBottom: 10 }}>교육 문의·신청</h2>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, maxWidth: 560, wordBreak: 'keep-all' }}>참여 가능한 과정과 일정, 장소를 확인해 안내해 드려요.</p>
          </motion.div>

          {/* Multi-step Form */}
          <motion.div variants={fadeUp} style={{ maxWidth: 560, margin: '0 auto 40px' }}>
            {/* Progress */}
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
              {[1, 2, 3].map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < 2 ? 1 : 'none' }}>
                  <div style={{ width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 12, fontWeight: 700, flexShrink: 0, background: step >= s ? '#12A79D' : '#e5e7eb', color: step >= s ? '#fff' : '#9ca3af', transition: 'all 0.3s' }}>{s}</div>
                  {i < 2 && <div style={{ flex: 1, height: 2, background: step > s ? '#12A79D' : '#e5e7eb', transition: 'background 0.3s', margin: '0 4px' }} />}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, fontSize: 12, fontFamily: MONO, letterSpacing: '0.02em' }}>
              {['과정 선택', '신청자 정보', '완료'].map((l, i) => (
                <span key={l} style={{ color: step === i + 1 ? '#12A79D' : '#9ca3af' }}>{l}</span>
              ))}
            </div>

            <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 20, padding: isMobile ? '24px 18px' : '36px 40px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#111', marginBottom: 18 }}>어떤 교육을 신청하시겠어요?</h3>
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>교육 과정 <span style={{ color: '#12A79D' }}>*</span></label>
                      <select value={course} onChange={(e) => setCourse(e.target.value)} style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${errors.course ? '#ef4444' : '#e5e7eb'}`, borderRadius: 10, fontSize: 14, color: '#111', background: '#fff', outline: 'none', boxSizing: 'border-box' }}>
                        <option value="">선택하세요</option>
                        <optgroup label="독스포츠 — 어질리티">
                          <option value="ag-hobby">어질리티 취미반</option>
                          <option value="ag-inter">어질리티 중급반</option>
                          <option value="ag-adv">어질리티 고급반</option>
                          <option value="ag-comp">어질리티 대회반</option>
                        </optgroup>
                        <optgroup label="그 외 교육 (정원이 차면 개강 · 사전 신청)">
                          <option value="ob-basic">오비디언스(복종) 훈련</option>
                          <option value="license">반려동물행동지도사 자격 준비</option>
                        </optgroup>
                        <option value="happy">햅삐 산책크루 · 펫티켓 교육 (원주시 무료) 모집 문의</option>
                      </select>
                      {errors.course && <p style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{errors.course}</p>}
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>신청 인원</label>
                      <select value={count} onChange={(e) => setCount(e.target.value)} style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, color: '#111', background: '#fff', outline: 'none', boxSizing: 'border-box' }}>
                        <option>1명</option><option>2명</option><option>3명 이상</option>
                      </select>
                    </div>
                    <div style={{ marginBottom: 18 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>문의 사항 (선택)</label>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="교육 일정, 비용, 반려동물 상태 등 궁금한 점을 적어주세요." style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, color: '#111', resize: 'vertical', minHeight: 72, outline: 'none', boxSizing: 'border-box' }} />
                    </div>
                    <button onClick={nextStep} style={{ width: '100%', padding: '12px 18px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' }}>다음 단계 →</button>
                  </motion.div>
                )}
                {step === 2 && (
                  <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#111', marginBottom: 18 }}>신청자 정보를 입력해 주세요</h3>
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>이름 <span style={{ color: '#12A79D' }}>*</span></label>
                      <input value={name} onChange={(e) => setName(e.target.value)} type="text" placeholder="홍길동" style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${errors.name ? '#ef4444' : '#e5e7eb'}`, borderRadius: 10, fontSize: 14, color: '#111', outline: 'none', boxSizing: 'border-box' }} />
                      {errors.name && <p style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{errors.name}</p>}
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>연락처 <span style={{ color: '#12A79D' }}>*</span></label>
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="010-0000-0000" style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${errors.phone ? '#ef4444' : '#e5e7eb'}`, borderRadius: 10, fontSize: 14, color: '#111', outline: 'none', boxSizing: 'border-box' }} />
                      {errors.phone && <p style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{errors.phone}</p>}
                    </div>
                    <div style={{ marginBottom: 22 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>거주 지역 <span style={{ color: '#12A79D' }}>*</span></label>
                      <select value={region} onChange={(e) => setRegion(e.target.value)} style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${errors.region ? '#ef4444' : '#e5e7eb'}`, borderRadius: 10, fontSize: 14, color: '#111', background: '#fff', outline: 'none', boxSizing: 'border-box' }}>
                        <option value="">선택하세요</option>
                        {['춘천', '원주', '강릉', '동해', '속초', '홍천', '평창', '인제', '양양', '강원도 기타', '강원도 외 지역'].map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                      {errors.region && <p style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{errors.region}</p>}
                    </div>
                    {errors.submit && <p role="alert" style={{ fontSize: 13, color: '#ef4444', marginBottom: 10, wordBreak: 'keep-all' }}>{errors.submit}</p>}
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button onClick={prevStep} style={{ flex: 1, padding: '12px 16px', borderRadius: 9999, border: '1.5px solid #e5e7eb', background: 'transparent', color: '#6b7280', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>← 이전</button>
                      <button onClick={nextStep} style={{ flex: 2, padding: '12px 16px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' }}>신청 완료 →</button>
                    </div>
                  </motion.div>
                )}
                {step === 3 && (
                  <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} style={{ textAlign: 'center', padding: '12px 0 8px' }}>
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1, type: 'spring', stiffness: 300 }} style={{ width: 60, height: 60, borderRadius: '50%', background: '#12A79D', color: '#fff', fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>✓</motion.div>
                    <h3 style={{ fontSize: 17, fontWeight: 700, color: '#111', marginBottom: 8 }}>신청이 접수되었습니다!</h3>
                    <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 24 }}>카카오채널로 이동하시면 담당자가<br />상세 일정과 비용을 안내해 드립니다.</p>
                    <a href="https://pf.kakao.com/_wipZX" target="_blank" rel="noopener noreferrer" style={{ display: 'block', padding: '13px 18px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none', textAlign: 'center' }}>카카오채널로 이동하기 →</a>
                    <div style={{ background: '#EDFAF8', border: '1px solid rgba(18,167,157,0.3)', borderRadius: 8, padding: '12px 14px', fontSize: 12, color: '#12A79D', lineHeight: 1.6, marginTop: 14 }}>
                      💡 메이트쉽 회원은 어질리티 클럽을 월 {won(PRICE_MEMBER)}(정가 {won(PRICE_LIST)})에 이용할 수 있어요.{' '}
                      <Link href="/mateship" style={{ color: '#12A79D', textDecoration: 'underline' }}>가입 안내 →</Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Contact Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 12 : 20, maxWidth: 900, margin: '0 auto' }}>
            {[
              { icon: '💬', title: '카카오채널로 문의', desc: '가장 빠른 방법이에요. 원하는 교육을 말씀해 주시면 일정과 장소를 안내해 드려요.', href: 'https://pf.kakao.com/_wipZX', label: '카카오로 문의하기 →', primary: true },
              { icon: '📞', title: '전화 문의', desc: '교육 내용과 일정, 비용을 전화로 안내해 드려요.', href: 'tel:033-813-0333', label: '033-813-0333 전화하기', primary: false },
            ].map((c) => (
              <motion.div key={c.title} variants={fadeUp} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: isMobile ? '22px 18px' : '32px 28px' }}>
                <div style={{ fontSize: 28, marginBottom: 12 }}>{c.icon}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#111', marginBottom: 6 }}>{c.title}</div>
                <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, marginBottom: 16 }}>{c.desc}</p>
                <a href={c.href} target={c.primary ? '_blank' : undefined} rel={c.primary ? 'noopener noreferrer' : undefined}
                  style={{ display: 'inline-flex', padding: '10px 18px', borderRadius: 9999, background: c.primary ? '#12A79D' : 'transparent', color: c.primary ? '#fff' : '#12A79D', fontSize: 12, fontWeight: 700, textDecoration: 'none', border: `1.5px solid #12A79D` }}>
                  {c.label}
                </a>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>
    </>
  );
}
