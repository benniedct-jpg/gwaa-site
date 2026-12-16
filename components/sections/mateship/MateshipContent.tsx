'use client';

import { useState } from 'react';
import Link from 'next/link';
import BenefitSuggest from './BenefitSuggest';
import { motion, AnimatePresence } from 'framer-motion';
import { useGWAADB } from '@/hooks/useGWAADB';
import { STORES } from '@/lib/db/gwaaDB';
import { MateshipPartner } from '@/types';
import Eyebrow from '@/components/ui/Eyebrow';
import CountUp from '@/components/shared/CountUp';
import { yearsRunning } from '@/lib/gwaa';
import { staggerContainer, fadeUp } from '@/lib/animations';
import { useIsMobile } from '@/hooks/useIsMobile';
import ProposalModal from '@/components/shared/ProposalModal';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const BEBAS = "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif";

const BENEFITS = [
  // 수현 확인(2026-12-03): 제휴는 세인트존스·인터불고 호텔, 휘닉스파크, 나투어리베 사료뿐. 할인율 표기 금지.
  { num: '01', icon: '🏨', title: '숙박 회원가', desc: '세인트존스(강릉)·인터불고(원주) 호텔, 휘닉스파크(평창)를 회원가로 이용해요.', color: 'blue' },
  // 수현 확인(2026-12-07): 협회 소속 훈련사 어질리티 클럽 정가 월 50만 → 회원 30만, 가입 즉시 적용.
  { num: '02', icon: '🎓', title: '어질리티 클럽 회원가', desc: '협회 소속 훈련사의 어질리티 클럽을 월 300,000원(정가 500,000원)에 이용해요. 가입 즉시 적용돼요.', color: 'blue', href: '/education#pricing', cta: '교육 안내 보기 →' },
  { num: '03', icon: '🥩', title: '나투어리베 사료 회원가', desc: '인섹트도그·요세라·레오나르도 등 나투어리베 사료를 회원가로 만나요.', color: 'green' },
  { num: '04', icon: '🎪', title: '행사 소식 먼저 받기', desc: '협회 행사 모집 소식을 회원에게 먼저 알려드려요. 금방 마감되는 행사도 놓치지 않게요.', color: 'green' },
  { num: '05', icon: '🤝', title: '반려인 네트워크', desc: '강원 반려인끼리 모여 정보도, 하루도 나눠요. 혼자보다 같이가 든든하니까요.', color: 'amber' },
];

const FAQS = [
  { q: '가입은 어떻게 하나요?', a: '아래 가입하기에서 이름과 연락처를 넣고 연회비를 카드로 결제하면 바로 회원으로 등록돼요. 결제가 끝나면 휴대폰 QR 회원증이 열려요. 궁금한 점은 카카오톡 채널로 물어봐 주세요.' },
  { q: '가입비가 있나요?', a: '연회비는 120,000원이며 한 번에 결제해요. 가입 후 휴대폰 QR 회원증을 이용할 수 있어요.' },
  { q: '어디서 혜택을 받을 수 있어요?', a: '강릉 세인트존스 호텔, 원주 인터불고 호텔, 평창 휘닉스파크, 나투어리베 사료(인섹트도그·요세라·레오나르도 등)에서 받으실 수 있어요. 협회 소속 훈련사의 어질리티 클럽도 회원가(월 300,000원)로 이용할 수 있어요.' },
  { q: '우리 애가 대형견인데, 가입에 제한이 있나요?', a: '가입에는 아무 제한이 없어요. 다만 가게마다 입장 기준이 조금씩 달라서, 방문 전에 한 번 확인해 주시면 좋아요.' },
  { q: '혜택은 언제부터 쓸 수 있나요?', a: '가입이 확인되면 폰에서 바로 쓰는 디지털 회원증(QR)을 발급해 드려요. 실물 카드 없이, 제휴처에서 QR만 보여주면 끝이에요.' },
  // 수현 확인(2026-12-07): 결제 후 7일 이내·혜택 미사용 시 전액 환불, 이후 환불 없음. 해지해도 남은 기간까지 혜택 유지.
  { q: '환불이나 해지는 어떻게 돼요?', a: '결제 후 7일 이내이고 회원 혜택을 한 번도 쓰지 않았다면 전액 환불해 드려요. 그 이후에는 환불되지 않아요. 해지는 언제든 할 수 있고, 해지해도 남은 기간까지 혜택은 그대로 쓸 수 있어요.' },
  { q: '사료 회원가는 어떻게 받아요?', a: '로그인 후 디지털 회원증 화면에서 회원 전용 할인가로 구매하실 수 있어요. 비회원에게 새어나가지 않도록 회원만 접근하는 방식이라, 혜택은 오롯이 식구들 몫이에요.' },
];

const CALC_ITEMS = [
  { label: '호텔·리조트 숙박', icon: '🏨', unit: '박', max: 10, saving: 30000 },
  { label: '반려동물 카페',    icon: '☕', unit: '회', max: 24, saving: 5000  },
  { label: '캠핑장 이용',      icon: '⛺', unit: '박', max: 12, saving: 20000 },
  { label: '반려동물 행사',    icon: '🎪', unit: '회', max: 12, saving: 10000 },
  { label: '교육 프로그램',    icon: '🎓', unit: '회', max: 10, saving: 25000 },
  { label: '반려동물 용품',    icon: '🛍️', unit: '회', max: 24, saving: 8000  },
  { label: '사료·간식',        icon: '🥩', unit: '회', max: 12, saving: 12000 },
];

// 연차는 해마다 자동 계산 (렌더 시점에 계산해야 해가 바뀌어도 맞음)
const getStats = () => [
  { value: 40000, suffix: '+', label: '함께한 반려인' },
  { value: yearsRunning(), suffix: '년째', label: '해마다 이어온 행사' },
  { value: 4,     suffix: '곳', label: '회원가 제휴처' },
];

function SocialProof() {
  const isMobile = useIsMobile();
  return (
    <section style={{ background: '#f9fafb', borderTop: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb' }}>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
        }}
      >
        {getStats().map((stat, i, all) => (
          <motion.div
            key={i}
            variants={fadeUp}
            custom={i * 0.1}
            style={{
              textAlign: 'center',
              padding: isMobile ? '36px 20px' : '52px 0',
              borderBottom: isMobile && i < all.length - 1 ? '1px solid #e5e7eb' : 'none',
              borderRight: !isMobile && i < all.length - 1 ? '1px solid #e5e7eb' : 'none',
            }}
          >
            <div style={{ fontFamily: BEBAS, fontSize: isMobile ? 'clamp(40px,10vw,56px)' : 'clamp(48px,5.5vw,64px)', color: '#12A79D', lineHeight: 1, letterSpacing: '0.02em', marginBottom: 10 }}>
              <CountUp value={stat.value} suffix={stat.suffix} />
            </div>
            <div style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', letterSpacing: '0.02em' }}>
              {stat.label}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 금액 근거 확인 전까지 노출 중단, 코드는 보관
function SavingsCalculator() {
  const [quantities, setQuantities] = useState(CALC_ITEMS.map(() => 2));
  const total = CALC_ITEMS.reduce((sum, item, i) => sum + item.saving * quantities[i], 0);
  const isMobile = useIsMobile();
  const px = isMobile ? '20px' : '60px';

  return (
    <section id="calculator" style={{ padding: `${isMobile ? '48px' : '68px'} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#EDFAF8', position: 'relative', overflow: 'hidden' }}>
      <motion.div
        animate={{ scale: [1, 1.12, 1], opacity: [0.05, 0.10, 0.05] }}
        transition={{ duration: 7, repeat: Infinity }}
        style={{ position: 'absolute', top: '-20%', right: '-10%', width: 360, height: 360, borderRadius: '50%', background: '#12A79D', filter: 'blur(80px)', pointerEvents: 'none' }}
      />
      <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }} style={{ position: 'relative' }}>
        <motion.div variants={fadeUp} style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'flex-start' : 'flex-end',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 28,
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ width: 24, height: 2, background: '#12A79D', borderRadius: 1 }} />
              <span style={{ fontFamily: MONO, fontSize: 12, color: '#12A79D', letterSpacing: '0.06em' }}>SAVINGS CALCULATOR</span>
            </div>
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 27 : 'clamp(24px, 3.4vw, 36px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1 }}>
              1년이면 이만큼 아껴요
            </h2>
          </div>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={total}
              initial={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              transition={{ duration: 0.2 }}
              style={{ textAlign: isMobile ? 'left' : 'right' }}
            >
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', marginBottom: 4 }}>내 예상 절약액</div>
              <div style={{ fontFamily: BEBAS, fontSize: isMobile ? 32 : 'clamp(32px, 4vw, 48px)', color: '#12A79D', letterSpacing: '0.04em' }}>
                {total.toLocaleString('ko-KR')}원
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: isMobile ? 10 : 14 }}>
          {CALC_ITEMS.map((item, i) => (
            <motion.div
              key={item.label}
              variants={fadeUp}
              custom={i * 0.05}
              style={{
                background: '#fff',
                border: '1.5px solid #e5e7eb',
                borderRadius: 14,
                padding: '16px 18px',
                ...(!isMobile && CALC_ITEMS.length % 2 !== 0 && i === CALC_ITEMS.length - 1
                  ? { gridColumn: 'span 2' }
                  : {}),
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13, color: '#111', fontWeight: 500 }}>{item.icon} {item.label}</span>
                <span style={{ fontFamily: MONO, fontSize: 12, color: '#12A79D', fontWeight: 700 }}>
                  {(item.saving * quantities[i]).toLocaleString('ko-KR')}원
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={item.max}
                value={quantities[i]}
                onChange={(e) => {
                  const q = [...quantities];
                  q[i] = Number(e.target.value);
                  setQuantities(q);
                }}
                style={{ width: '100%', accentColor: '#12A79D' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6b7280', marginTop: 6, fontFamily: MONO }}>
                <span>0{item.unit}</span>
                <span style={{ color: '#12A79D', fontWeight: 700 }}>{quantities[i]}{item.unit}</span>
                <span>{item.max}{item.unit}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

function FAQAccordion() {
  const [open, setOpen] = useState<number | null>(null);
  const isMobile = useIsMobile();
  const px = isMobile ? '20px' : '60px';

  return (
    <section id="faq" style={{ padding: `${isMobile ? '48px' : '68px'} ${px}`, paddingBottom: isMobile ? '120px' : '88px', borderBottom: '1px solid #e5e7eb', background: '#f8fafb' }}>
      <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}>
        <motion.div variants={fadeUp} style={{ marginBottom: 28 }}>
          <Eyebrow text="FAQ" />
          <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 27 : 'clamp(24px, 3.6vw, 38px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1 }}>
            자주 묻는 질문
          </h2>
        </motion.div>

        <div style={{ maxWidth: 720 }}>
          {FAQS.map((faq, i) => (
            <motion.div key={i} variants={fadeUp} custom={i * 0.04} style={{ borderBottom: '1px solid #e5e7eb', overflow: 'hidden' }}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ fontSize: 14, color: '#111', fontWeight: 500, lineHeight: 1.5 }}>{faq.q}</span>
                <motion.span
                  animate={{ rotate: open === i ? 45 : 0 }}
                  style={{ fontSize: 20, color: open === i ? '#12A79D' : '#9ca3af', flexShrink: 0, marginLeft: 16 }}
                >
                  +
                </motion.span>
              </button>
              <AnimatePresence>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, paddingBottom: 18 }}>{faq.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

export default function MateshipContent({ initialData }: { initialData?: MateshipPartner[] }) {
  const { data: partners, loading } = useGWAADB<MateshipPartner>(STORES.MATESHIP, initialData);
  const isMobile = useIsMobile();
  const [proposalOpen, setProposalOpen] = useState(false);
  const [cat, setCat] = useState('전체');
  const cats = ['전체', ...Array.from(new Set(partners.map((p) => p.type).filter(Boolean)))];
  const shownPartners = cat === '전체' ? partners : partners.filter((p) => p.type === cat);
  const px = isMobile ? '20px' : '60px';
  const py = isMobile ? '48px' : '68px';

  return (
    <>
      {/* 모바일 스티키 CTA */}
      {isMobile && (
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 400,
          background: 'rgba(255,255,255,0.97)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderTop: '1px solid #e5e7eb',
          padding: '12px 20px',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}>
          <Link
            href="/membership/join"
            style={{
              display: 'block',
              textAlign: 'center',
              padding: '14px 20px',
              borderRadius: 12,
              background: '#12A79D',
              color: '#fff',
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: '0.04em',
              textDecoration: 'none',
              boxShadow: '0 4px 16px rgba(18,167,157,0.35)',
            }}
          >
메이트쉽 가입하기 · 연회비 120,000원 →
          </Link>
        </div>
      )}

      {/* 1. Social Proof — 숫자로 신뢰 */}
      <SocialProof />

      {/* 2. Benefits — 혜택 먼저 이해 */}
      <section id="benefits" style={{ padding: `${py} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#f8fafb' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 28 }}>
            <Eyebrow text="FULL BENEFITS" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 27 : 'clamp(24px, 3.6vw, 38px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1 }}>
              메이트라서 누리는 것들
            </h2>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: isMobile ? 12 : 16 }}>
            {BENEFITS.map((b, i) => (
              <motion.div
                key={b.num}
                variants={fadeUp}
                custom={i * 0.05}
                whileHover={!isMobile ? { y: -4, boxShadow: '0 8px 28px rgba(0,0,0,0.08)' } : undefined}
                style={{
                  background: '#fff',
                  border: '1.5px solid #e5e7eb',
                  borderRadius: 14,
                  padding: isMobile ? '18px 20px' : '24px 26px',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#6b7280', marginBottom: 8 }}>{b.num}</div>
                <div style={{ fontSize: 28, marginBottom: 10 }}>{b.icon}</div>
                <h3 style={{ fontFamily: BEBAS, fontSize: 20, color: '#111', letterSpacing: '0.02em', marginBottom: 6 }}>{b.title}</h3>
                <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, wordBreak: 'keep-all' }}>{b.desc}</p>
                {'href' in b && b.href && (
                  <Link href={b.href} style={{ display: 'inline-block', marginTop: 10, fontSize: 13, fontWeight: 700, color: '#0b5e58' }}>{b.cta}</Link>
                )}
              </motion.div>
            ))}
          </div>
          <BenefitSuggest />
        </motion.div>
      </section>

      {/* 3. 절약액 계산기 — 금액 근거가 확인되지 않아 노출 중단(2026-12-03). 근거 확보 시 CALC_ITEMS를 고쳐 다시 켠다. */}

      {/* 4. Partners */}
      <section id="partners" style={{ padding: `${py} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 28 }}>
            <Eyebrow text="PARTNERS" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 27 : 'clamp(24px, 3.6vw, 38px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1 }}>
              함께하는 브랜드
            </h2>
          </motion.div>
          {!loading && cats.length > 2 && (
            <motion.div variants={fadeUp} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
              {cats.map((c) => (
                <button key={c} onClick={() => setCat(c)} style={{ fontSize: 13, padding: '8px 15px', borderRadius: 9999, cursor: 'pointer', fontFamily: MONO, border: cat === c ? '1.5px solid #12A79D' : '1.5px solid #e5e7eb', background: cat === c ? '#12A79D' : '#fff', color: cat === c ? '#fff' : '#6b7280', fontWeight: 700 }}>{c}</button>
              ))}
            </motion.div>
          )}
          {!loading && (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', gap: isMobile ? 10 : 14 }}>
              {shownPartners.map((p, i) => (
                <motion.div
                  key={p.id ?? i}
                  variants={fadeUp}
                  custom={i * 0.04}
                  whileHover={!isMobile ? { y: -3, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' } : undefined}
                  style={{ borderRadius: 14, overflow: 'hidden', border: '1.5px solid #e5e7eb' }}
                >
                  {/* 상세 페이지(지난 요금표)는 닫아 둠 — 카드만 보여 준다 */}
                  <div style={{ display: 'block', color: 'inherit' }}>
                    <div style={{ position: 'relative', height: 70, background: p.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>
                      {p.imageData ? <img src={p.imageData} alt={p.name} style={{ height: 50, objectFit: 'contain' }} /> : p.icon}
                      <span style={{ position: 'absolute', top: 8, right: 8, fontSize: 9.5, fontWeight: 800, color: '#0D7E76', background: 'rgba(255,255,255,0.92)', padding: '2px 7px', borderRadius: 9999 }}>회원 전용</span>
                    </div>
                    <div style={{ padding: '12px 14px' }}>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#111', marginBottom: 3 }}>{p.name}</h3>
                      <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 3 }}>{[p.region && p.region !== '-' ? p.region : (p.type === '사료' || p.type === '펫케어' ? '나투어리베 브랜드' : ''), p.type].filter((v) => v && v !== '-').join(' · ')}</p>
                      <p style={{ fontSize: 12, color: '#12A79D', fontWeight: 700 }}>✨ {p.discount}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* 업체 제휴 제안 CTA */}
          <motion.div variants={fadeUp} style={{ marginTop: isMobile ? 24 : 32 }}>
            <div style={{
              background: '#EDFAF8', border: '1.5px solid #BFF3EC', borderRadius: 18,
              padding: isMobile ? '24px 22px' : '30px 36px',
              display: 'flex', flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 16,
            }}>
              <div>
                <div style={{ fontFamily: MONO, fontSize: 11, color: '#12A79D', letterSpacing: '0.1em', fontWeight: 700, marginBottom: 8 }}>FOR BUSINESSES</div>
                <h3 style={{ fontFamily: BEBAS, fontSize: isMobile ? 24 : 30, color: '#111', letterSpacing: '0.02em', margin: '0 0 6px' }}>함께할 브랜드, 찾고 있어요</h3>
                <p style={{ fontSize: 13.5, color: '#374151', lineHeight: 1.6, margin: 0, wordBreak: 'keep-all' }}>
                  반려동물 · 여행 · 캠핑 · 펫푸드 브랜드라면, 4만 반려인과 이어드릴게요. 먼저 손 내밀어 주시면 바로 연락드릴게요.
                </p>
              </div>
              <button
                onClick={() => setProposalOpen(true)}
                style={{
                  flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '14px 30px', borderRadius: 9999, background: '#12A79D', color: '#fff',
                  fontSize: 14.5, fontWeight: 700, letterSpacing: '0.02em', border: 'none', cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(18,167,157,0.28)', whiteSpace: 'nowrap',
                }}
              >
                제휴 제안하기 →
              </button>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* 5. Join — 가입까지 24시간 */}
      <section id="join" style={{ padding: `${py} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#EDFAF8' }}>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}>
          <motion.div variants={fadeUp} style={{ marginBottom: 12 }}>
            <Eyebrow text="HOW TO JOIN" />
            <h2 style={{ fontFamily: BEBAS, fontSize: isMobile ? 27 : 'clamp(24px, 3.6vw, 38px)', color: '#111', letterSpacing: '0.02em', lineHeight: 1, marginBottom: 8 }}>
              지금 가입하면, 바로 식구예요
            </h2>
            <p style={{ fontSize: 14, color: '#374151', marginBottom: 32 }}>연회비 120,000원을 한 번에 결제해요.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: isMobile ? 20 : 20, marginBottom: 40 }}>
            {['가입 페이지에서 정보 입력', '연회비 카드 결제', '회원 등록·회원번호 발급', '디지털 회원증 즉시 발급'].map((step, i) => (
              <motion.div key={i} variants={fadeUp} custom={i * 0.06} style={{ textAlign: 'center' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', margin: '0 auto 12px', background: '#12A79D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: BEBAS, fontSize: 20, color: '#fff' }}>
                  {i + 1}
                </div>
                <p style={{ fontSize: 12, color: '#374151', lineHeight: 1.6 }}>{step}</p>
              </motion.div>
            ))}
          </div>
          <motion.div variants={fadeUp} style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              href="/membership/join"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '15px 36px', borderRadius: 9999,
                background: '#12A79D', color: '#fff',
                fontSize: 15, fontWeight: 700, letterSpacing: '0.04em',
                boxShadow: '0 4px 20px rgba(18,167,157,0.35)',
                textDecoration: 'none', whiteSpace: 'nowrap',
              }}
            >
              메이트쉽 가입하기 →
            </Link>
            <Link
              href="tel:033-813-0333"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '15px 36px', borderRadius: 9999,
                background: '#fff', color: '#374151',
                border: '1.5px solid #d1d5db',
                fontSize: 15, fontWeight: 600, letterSpacing: '0.04em',
                textDecoration: 'none', whiteSpace: 'nowrap',
              }}
            >
              📞 033-813-0333
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* 6. FAQ */}
      <FAQAccordion />

      <ProposalModal kind="mateship" open={proposalOpen} onClose={() => setProposalOpen(false)} />
    </>
  );
}
