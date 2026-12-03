'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { safeLink } from '@/lib/utils';
import { useGWAADB } from '@/hooks/useGWAADB';
import { STORES } from '@/lib/db/gwaaDB';
import { ActivityCard } from '@/types';
import Eyebrow from '@/components/ui/Eyebrow';
import Badge from '@/components/ui/Badge';
import { staggerContainer, fadeUp } from '@/lib/animations';
import { useIsMobile } from '@/hooks/useIsMobile';
import { CardSkeleton } from '@/components/ui/Skeleton';

const TAG_COLORS: Record<string, 'green' | 'blue' | 'amber'> = {
  green: 'green', blue: 'blue', amber: 'amber',
};

function ActivityCardItem({ card, isMobile }: { card: ActivityCard; isMobile: boolean }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={!isMobile ? { y: -6, boxShadow: '0 12px 40px rgba(0,0,0,0.12)', borderColor: 'rgba(18,167,157,0.3)' } : undefined}
      style={{
        background: '#fff',
        border: '1.5px solid #e5e7eb',
        borderRadius: 14,
        overflow: 'hidden',
        transition: 'border-color 0.25s',
      }}
    >
      {/* Image */}
      <div style={{
        height: isMobile ? 160 : 220,
        background: card.imageData
          ? `url(${card.imageData}) center/cover no-repeat`
          : 'linear-gradient(135deg, #EDFAF8 0%, #D6F5F1 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 56,
      }}>
        {!card.imageData && card.icon}
      </div>

      {/* Body */}
      <div style={{ padding: isMobile ? '16px 18px 20px' : '22px 24px 26px' }}>
        <div style={{ marginBottom: 10 }}>
          <Badge variant={TAG_COLORS[card.tagColor] ?? 'gray'}>{card.tag}</Badge>
        </div>
        <h3 style={{
          fontFamily: "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif",
          fontSize: isMobile ? 22 : 26,
          letterSpacing: '0.02em',
          color: '#111',
          marginBottom: 8,
          lineHeight: 1.1,
        }}>
          {card.title}
        </h3>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, fontWeight: 400, marginBottom: 16 }}>
          {card.desc}
        </p>
        <Link
          href={safeLink(card.link)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif",
            fontSize: 12, fontWeight: 700, color: '#12A79D',
            letterSpacing: '0.04em', textDecoration: 'none',
            transition: 'gap 0.2s',
          }}
        >
          {card.linkText}
        </Link>
      </div>
    </motion.div>
  );
}

export default function ActivityCards({ initialData }: { initialData?: ActivityCard[] }) {
  const { data: cards, loading } = useGWAADB<ActivityCard>(STORES.ACTIVITY, initialData);
  const isMobile = useIsMobile();
  const px = isMobile ? '20px' : '60px';

  if (loading) return (
    <section style={{ padding: `${isMobile ? '56px' : '88px'} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#f8fafb' }}>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: isMobile ? 14 : 20 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <CardSkeleton key={i} aspectRatio={isMobile ? '16/9' : '220/220'} />
        ))}
      </div>
    </section>
  );

  return (
    <section style={{ padding: `${isMobile ? '56px' : '88px'} ${px}`, borderBottom: '1px solid #e5e7eb', background: '#f8fafb' }}>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
      >
        <motion.div variants={fadeUp}>
          <Eyebrow text="CORE ACTIVITIES" />
          <h2 style={{
            fontFamily: "'Bebas Neue', var(--font-gothic), 'Apple SD Gothic Neo', sans-serif",
            fontSize: isMobile ? 32 : 'clamp(26px, 5.5vw, 52px)',
            color: '#111', letterSpacing: '0.02em', lineHeight: 1,
            marginBottom: 8,
          }}>
            GWAA가 하는 일
          </h2>
          <p style={{
            fontSize: 15, color: '#374151', lineHeight: 1.6,
            fontWeight: 400, maxWidth: 560, marginBottom: 32,
          }}>
            교육부터 행사, 멤버십까지. 강원도 반려동물 문화를 만드는 세 가지 핵심 활동을 소개합니다.
          </p>
        </motion.div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
          gap: isMobile ? 14 : 20,
        }}>
          {cards.map((card) => (
            <ActivityCardItem key={card.id ?? card.order} card={card} isMobile={isMobile} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
