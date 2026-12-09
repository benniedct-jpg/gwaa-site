'use client';

// 관리자 공통 타입·스타일·작은 부품 (2026-12-09 page.tsx에서 분리)
import { motion } from 'framer-motion';

export type SurveyRow = {
  id: number; event_id: number; overall?: number; programs?: string; revisit?: number;
  rating_program?: number; rating_booth?: number; rating_facility?: number; rating_safety?: number;
  source?: string; region?: string; pet_with?: boolean; liked?: string; improve?: string; phone?: string; created_at?: string;
};
export type SurveyStats = {
  total: number; overall: number | null; revisit: number | null;
  rating_program: number | null; rating_booth: number | null; rating_facility: number | null; rating_safety: number | null;
  programCounts: Record<string, number>; sourceCounts: Record<string, number>; regionCounts: Record<string, number>; petWith: number;
};

export type SellerDirEntry = {
  id: number; brand_name: string; rep_name?: string; phone?: string; email?: string;
  category?: string; items?: string; sns?: string; biz_no?: string; memo?: string;
  logo_url?: string; strengths?: string;
  event_history: { event_id: number; status: string; join_type?: string; applied_at?: string }[];
  event_count: number; last_status?: string; last_applied_at?: string;
};

export type Seller = {
  id: number; event_id: number; brand_name: string; rep_name: string; phone: string; email?: string;
  category?: string; items?: string; needs_power?: boolean; needs_table?: boolean; vehicle?: string;
  sns?: string; biz_no?: string; status: string; admin_note?: string; created_at?: string;
  join_type?: string; sponsor_items?: string; fee_paid?: boolean; notified_at?: string;
  logo_url?: string;
  strengths?: string;
};

export interface Payment { id?: number; payment_id?: string; kind?: string; amount?: number; name?: string; phone?: string; email?: string; status?: string; paid_at?: string; created_at?: string; }

export interface Proposal {
  id?: number; kind?: string; name?: string; region?: string; category?: string;
  contact?: string; email?: string; link?: string; message?: string; created_at?: string;
}

export interface Member {
  id?: number; member_no?: string; name?: string; phone?: string; email?: string;
  region?: string; status?: string; plan?: string; joined_at?: string; expires_at?: string;
  note?: string; created_at?: string;
}

export type Booking = {
  id?: number; event_id?: number; booking_type?: string; booking_label?: string; date_label?: string;
  zone?: string; site?: string; headcount?: number; tshirt_sizes?: string[];
  name?: string; phone?: string; email?: string; pet_name?: string; pet_breed?: string;
  pet_age?: string; pet_vaccine?: string; request?: string; amount?: number;
  status?: string; created_at?: string; ticket_token?: string; checked_in_at?: string;
  pay_method?: string; payment_key?: string; paid_at?: string; ticket_sent_at?: string;
};

// ── 클래스(웰니스) 신청 집계 — bookings의 tshirt_sizes에서 파싱 ──
// 단가: 낭만기버존(RG) 15,000 · 아로마 10,000 · 그 외 25,000 (홈페이지 결제 기준)
export type ClassRow = { person: string; slot: string; count: number; tier: 'RG' | '일반' | '아로마'; unit: number; amount: number };
export type ClassGroup = { name: string; count: number; amount: number; rows: ClassRow[] };
export function classBreakdown(bookings: Booking[]): { groups: ClassGroup[]; totalCount: number; totalAmount: number } {
  const strip = (s: string) => s.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}️]/gu, '').replace(/\s{2,}/g, ' ').trim();
  const isDummy = (b: Booking) => String(b.email ?? '').toLowerCase() === 'bennie.dct@gmail.com' || /홍보용|광고용|테스트/.test(String(b.name ?? ''));
  const norm = (l: string) => { const s = strip(l); if (s.includes('아로마')) return '아로마 DIY'; if (s.includes('핸드팬')) return '핸드팬 사운드힐링'; if (s.includes('아크로')) return '아크로요가'; if (s.includes('훌라')) return '훌라댄스 & 공연'; if (s.includes('퍼피')) return '퍼피요가'; if (s.includes('애니멀')) return '애니멀플로우'; return s.split(' · ')[0]; };
  const slotOf = (l: string) => { const s = strip(l); const m = s.match(/·\s*(.+?)(?:\s*×|$)/); return (m ? m[1] : '').replace(/아로마.*/, '').trim(); };
  const order = ['핸드팬 사운드힐링', '아크로요가', '훌라댄스 & 공연', '퍼피요가', '애니멀플로우', '아로마 DIY'];
  const map: Record<string, ClassGroup> = {};
  for (const b of bookings) {
    if (b.status === 'cancelled' || isDummy(b)) continue;
    const arr = Array.isArray(b.tshirt_sizes) ? b.tshirt_sizes : [];
    const rg = b.zone === '낭만기버존';
    for (const e of arr) {
      const cnt = /×\s*(\d+)\s*명/.test(e) ? Number(RegExp.$1) : 1;
      const name = norm(e); const isAroma = name === '아로마 DIY';
      const tier: ClassRow['tier'] = isAroma ? '아로마' : rg ? 'RG' : '일반';
      // 클래스 전용 무료 예약(웰니스 등 booking_type 'class' · 0원)은 0원. 펫스카웃 객실 배정분(room·0원)은 기존 집계 유지
      const unit = b.booking_type === 'class' && Number(b.amount) === 0 ? 0 : isAroma ? 10000 : rg ? 15000 : 25000;
      const g = map[name] = map[name] || { name, count: 0, amount: 0, rows: [] };
      g.count += cnt; g.amount += unit * cnt;
      g.rows.push({ person: String(b.name ?? ''), slot: isAroma ? '택1' : slotOf(e), count: cnt, tier, unit, amount: unit * cnt });
    }
  }
  const groups = Object.values(map).sort((a, b) => {
    const ia = order.indexOf(a.name), ib = order.indexOf(b.name);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  groups.forEach((g) => g.rows.sort((a, b) => a.slot.localeCompare(b.slot) || a.person.localeCompare(b.person)));
  return { groups, totalCount: groups.reduce((s, g) => s + g.count, 0), totalAmount: groups.reduce((s, g) => s + g.amount, 0) };
}

export type Application = {
  id?: number;
  at?: string; type?: 'mateship' | 'education';
  ownerName?: string; ownerPhone?: string; ownerRegion?: string;
  course?: string; count?: string; note?: string;
  petType?: string; petAge?: string; petName?: string;
  // 현재 공개 폼(문의하기·교육신청)이 저장하는 스키마
  name?: string; phone?: string; email?: string; region?: string; message?: string; created_at?: string;
  replied_at?: string | null; // 답변 완료 표시(2026-12-09)
};

// 문의(contact)=지역 없음 / 교육·메이트쉽 신청=지역 있음 으로 구분
export const isInquiry = (a: Application) => !(a.region || a.ownerRegion);
export const appDate = (a: Application) => a.created_at || a.at || '';
export const appName = (a: Application) => a.name || a.ownerName || '-';
export const appPhone = (a: Application) => a.phone || a.ownerPhone || '-';

export type HeroImage = { id: number; imageData?: string };

export function Toast({ msg, err }: { msg: string; err?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
      style={{ position: 'fixed', bottom: 24, right: 24, background: '#1a1a1a', color: '#fff', padding: '11px 18px', borderRadius: 8, fontSize: 13, zIndex: 9999, borderLeft: `3px solid ${err ? '#ef4444' : '#4FE0D3'}`, boxShadow: '0 4px 20px rgba(0,0,0,.3)' }}
    >{msg}</motion.div>
  );
}

export const modalOverlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: 24 };
export const modalBoxStyle: React.CSSProperties = { background: '#fff', borderRadius: 20, padding: 36, width: 'min(540px, 100%)', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 24px 80px rgba(0,0,0,.2)' };
export const fieldStyle: React.CSSProperties = { marginBottom: 16 };
export const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 };
export const inputStyle: React.CSSProperties = { width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, color: '#111', outline: 'none', boxSizing: 'border-box' };
export const btnSave: React.CSSProperties = { padding: '8px 20px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' };
export const btnCancel: React.CSSProperties = { padding: '8px 20px', borderRadius: 9999, border: '1.5px solid #e5e7eb', background: 'transparent', color: '#6b7280', fontSize: 13, fontWeight: 700, cursor: 'pointer' };
export const btnEdit: React.CSSProperties = { fontSize: 11, padding: '5px 12px', borderRadius: 6, border: '1px solid #e5e7eb', background: 'none', cursor: 'pointer', color: '#6b7280' };
export const btnDel: React.CSSProperties = { fontSize: 11, padding: '5px 12px', borderRadius: 6, border: '1px solid #e5e7eb', background: 'none', cursor: 'pointer', color: '#ef4444' };

export function SectionHeader({ title, sub, onAdd, addLabel = '+ 추가' }: { title: string; sub?: string; onAdd?: () => void; addLabel?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111827', margin: '0 0 4px' }}>{title}</h1>
        {sub && <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>{sub}</p>}
      </div>
      {onAdd && <button onClick={onAdd} style={{ padding: '8px 18px', borderRadius: 9999, background: '#12A79D', color: '#fff', fontSize: 12, fontWeight: 700, border: 'none', cursor: 'pointer' }}>{addLabel}</button>}
    </div>
  );
}

export function ImageUploadBox({ imageData, onPick, onRemove, ratio = '16/9', placeholder = '🖼️' }: { imageData?: string | null; onPick: (e: React.ChangeEvent<HTMLInputElement>) => void; onRemove?: () => void; ratio?: string; placeholder?: string }) {
  return (
    <div style={fieldStyle}>
      <div style={{ aspectRatio: ratio, borderRadius: 8, background: imageData ? `url(${imageData}) center/cover` : 'linear-gradient(135deg,#EDFAF8,#D6F5F1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, border: '1.5px solid #e5e7eb', marginBottom: 8 }}>
        {!imageData && placeholder}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <label style={{ fontSize: 11, fontWeight: 600, padding: '5px 12px', borderRadius: 6, cursor: 'pointer', border: '1.5px solid #e5e7eb', color: '#374151' }}>
          이미지 선택 <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={onPick} />
        </label>
        {imageData && onRemove && <button type="button" onClick={onRemove} style={{ fontSize: 11, padding: '5px 12px', borderRadius: 6, border: '1px solid #e5e7eb', background: 'none', cursor: 'pointer', color: '#9ca3af' }}>삭제</button>}
      </div>
    </div>
  );
}

