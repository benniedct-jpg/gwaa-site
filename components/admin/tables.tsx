'use client';

import { useState } from 'react';

// 관리자 목록 표 — 데스크톱은 표, 모바일(899px 이하)은 카드 (2026-12-09 page.tsx에서 분리)
import { appDate, appName, appPhone, type Application, type Booking, type Seller } from './shared';

export function ReplyCell({ a, onReply }: { a: Application; onReply?: (a: Application) => void }) {
  if (!onReply) return null;
  return a.replied_at
    ? <button onClick={() => onReply(a)} title="눌러서 답변 전으로 되돌리기" style={{ fontSize: 12, fontWeight: 700, color: '#166534', background: '#f0fdf4', border: 'none', borderRadius: 999, padding: '4px 10px', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>✓ 답변 완료</button>
    : <button onClick={() => onReply(a)} style={{ fontSize: 12, fontWeight: 700, color: '#92400e', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 999, padding: '4px 10px', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>답변 전 · 완료 표시</button>;
}

function AppTableDesktop({ apps, short, onReply }: { apps: Application[]; short?: boolean; onReply?: (a: Application) => void }) {
  if (apps.length === 0) {
    return <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody><tr><td style={{ textAlign: 'center', padding: 40, color: '#9ca3af', fontSize: 13 }}>신청 내역이 없습니다</td></tr></tbody></table>;
  }
  const thStyle: React.CSSProperties = { fontFamily: "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif", fontSize: 12, fontWeight: 600, letterSpacing: 0, color: '#9ca3af', textAlign: 'left', padding: '11px 20px', background: '#f8fafc', borderBottom: '1px solid #e5e7eb' };
  const tdStyle: React.CSSProperties = { fontSize: 13, color: '#6b7280', padding: '13px 20px', borderBottom: '1px solid #e5e7eb', verticalAlign: 'middle' };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {onReply && <th style={thStyle}>답변</th>}<th style={thStyle}>신청일시</th><th style={thStyle}>유형</th><th style={thStyle}>신청자</th><th style={thStyle}>연락처</th>
            {!short && <th style={thStyle}>지역</th>}<th style={thStyle}>내용</th>
          </tr>
        </thead>
        <tbody>
          {apps.map((a, i) => (
            <tr key={i} style={{ background: a.replied_at ? '#fafafa' : undefined }}>
              {onReply && <td style={tdStyle}><ReplyCell a={a} onReply={onReply} /></td>}
              <td style={tdStyle}>{appDate(a) ? new Date(appDate(a)).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'}</td>
              <td style={tdStyle}><span style={{ fontSize: 10, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: a.type === 'mateship' ? '#EDFAF8' : '#eff6ff', color: a.type === 'mateship' ? '#0A5F59' : '#1e40af' }}>{a.type === 'mateship' ? '메이트쉽' : '교육'}</span></td>
              <td style={tdStyle}>{appName(a)}</td>
              <td style={tdStyle}>{appPhone(a)}</td>
              {!short && <td style={tdStyle}>{a.region || a.ownerRegion || '-'}</td>}
              <td style={tdStyle}>{a.course || a.message || a.petType || a.petName || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SellerTable({ sellers, onUpdate, eventName }: { sellers: Seller[]; onUpdate: (id: number, patch: { status?: string; admin_note?: string; fee_paid?: boolean }) => void; eventName?: (id?: number) => string }) {
  const STAT: Record<string, { label: string; bg: string; color: string }> = {
    pending: { label: '대기', bg: '#fef3c7', color: '#92400e' },
    approved: { label: '승인', bg: '#D6F5F1', color: '#0D7E76' },
    waitlist: { label: '보류', bg: '#e0e7ff', color: '#3730a3' },
    rejected: { label: '반려', bg: '#fee2e2', color: '#b91c1c' },
  };
  const chip = (on: boolean, txt: string) => on ? <span style={{ fontSize: 11, background: '#EDFAF8', color: '#0D7E76', border: '1px solid #BFF3EC', borderRadius: 6, padding: '2px 7px', marginRight: 5 }}>{txt}</span> : null;
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {sellers.map((s) => {
        const st = STAT[s.status] || STAT.pending;
        return (
          <div key={s.id} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '16px 18px', background: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  {eventName && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 9999, color: '#374151', background: '#f3f4f6', border: '1px solid #e5e7eb' }}>{eventName(s.event_id)}</span>}
                  {s.logo_url && /* eslint-disable-next-line @next/next/no-img-element */ (
                    <img src={s.logo_url} alt="로고" style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff' }} />
                  )}
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#111' }}>{s.brand_name}</span>
                  <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                  {s.join_type === 'fee'
                    ? <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: s.fee_paid ? '#D6F5F1' : '#fff7ed', color: s.fee_paid ? '#0D7E76' : '#c2410c', border: `1px solid ${s.fee_paid ? '#BFF3EC' : '#fed7aa'}` }}>참가비 2만원{s.fee_paid ? ' · 입금완료' : ' · 미입금'}</span>
                    : <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' }}>후원물품</span>}
                  {s.notified_at && <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: '#D6F5F1', color: '#0D7E76' }}>✓ 선정메일 발송</span>}
                  {s.category && <span style={{ fontSize: 11, color: '#6b7280' }}>· {s.category}</span>}
                </div>
                <div style={{ fontSize: 12.5, color: '#4b5563', lineHeight: 1.7 }}>
                  대표 {s.rep_name} · {s.phone}{s.email ? ` · ${s.email}` : ''}
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>{s.created_at ? new Date(s.created_at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</div>
            </div>

            {s.items && <div style={{ fontSize: 12.5, color: '#374151', marginTop: 8, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{s.items}</div>}
            {s.strengths && (
              <div style={{ fontSize: 12.5, color: '#0A5F59', marginTop: 8, lineHeight: 1.6, whiteSpace: 'pre-wrap', background: '#EDFAF8', border: '1px solid #BFF3EC', borderRadius: 8, padding: '8px 10px' }}>
                💪 강점·특장점 (MC·소개용): {s.strengths}
              </div>
            )}
            {s.join_type !== 'fee' && s.sponsor_items && (
              <div style={{ fontSize: 12.5, color: '#1e40af', marginTop: 8, lineHeight: 1.6, whiteSpace: 'pre-wrap', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 8, padding: '8px 10px' }}>
                🎁 후원물품: {s.sponsor_items}
              </div>
            )}

            <div style={{ marginTop: 8 }}>
              {chip(!!s.needs_power, '전기 필요')}
              {chip(!!s.needs_table, '테이블 필요')}
              {s.vehicle && <span style={{ fontSize: 11, color: '#6b7280' }}>🚗 {s.vehicle} </span>}
              {s.sns && <span style={{ fontSize: 11, color: '#6b7280' }}>· {s.sns} </span>}
              {s.biz_no && <span style={{ fontSize: 11, color: '#6b7280' }}>· 사업자 {s.biz_no}</span>}
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
              {(['approved', 'waitlist', 'rejected', 'pending'] as const).map((tg) => {
                const meta = STAT[tg];
                const active = s.status === tg;
                return (
                  <button key={tg} disabled={active} onClick={() => onUpdate(s.id, { status: tg })}
                    style={{ fontSize: 12, fontWeight: 700, padding: '7px 14px', borderRadius: 8, cursor: active ? 'default' : 'pointer',
                      border: active ? 'none' : `1px solid ${meta.color}33`, background: active ? meta.bg : '#fff', color: meta.color, opacity: active ? 0.6 : 1 }}>
                    {active ? `● ${meta.label}` : meta.label}
                  </button>
                );
              })}
              {s.join_type === 'fee' && (
                <button onClick={() => onUpdate(s.id, { fee_paid: !s.fee_paid })}
                  style={{ fontSize: 12, fontWeight: 700, padding: '7px 14px', borderRadius: 8, cursor: 'pointer', marginLeft: 'auto',
                    border: '1px solid #fdba74', background: s.fee_paid ? '#D6F5F1' : '#fff7ed', color: s.fee_paid ? '#0D7E76' : '#c2410c' }}>
                  {s.fee_paid ? '✓ 입금완료 (해제)' : '참가비 입금확인'}
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input defaultValue={s.admin_note || ''} placeholder="관리자 메모 (엔터로 저장)"
                onKeyDown={(e) => { if (e.key === 'Enter') onUpdate(s.id, { admin_note: (e.target as HTMLInputElement).value }); }}
                style={{ flex: 1, fontSize: 12, padding: '8px 10px', border: '1px solid #e5e7eb', borderRadius: 8, color: '#111', fontFamily: 'inherit' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function InquiryTableDesktop({ apps, onReply }: { apps: Application[]; onReply?: (a: Application) => void }) {
  if (apps.length === 0) {
    return <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody><tr><td style={{ textAlign: 'center', padding: 40, color: '#9ca3af', fontSize: 13 }}>문의 내역이 없습니다</td></tr></tbody></table>;
  }
  const thStyle: React.CSSProperties = { fontFamily: "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif", fontSize: 12, fontWeight: 600, letterSpacing: 0, color: '#9ca3af', textAlign: 'left', padding: '11px 20px', background: '#f8fafc', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' };
  const tdStyle: React.CSSProperties = { fontSize: 13, color: '#6b7280', padding: '13px 20px', borderBottom: '1px solid #e5e7eb', verticalAlign: 'top' };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={thStyle}>답변</th><th style={thStyle}>접수일시</th><th style={thStyle}>유형</th><th style={thStyle}>이름</th>
            <th style={thStyle}>연락처</th><th style={thStyle}>이메일</th><th style={thStyle}>문의 내용</th>
          </tr>
        </thead>
        <tbody>
          {apps.map((a, i) => (
            <tr key={i} style={{ background: a.replied_at ? '#fafafa' : undefined }}>
              <td style={tdStyle}><ReplyCell a={a} onReply={onReply} /></td>
              <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{appDate(a) ? new Date(appDate(a)).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'}</td>
              <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}><span style={{ fontSize: 10, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: '#fef3c7', color: '#92400e' }}>{a.course || '문의'}</span></td>
              <td style={{ ...tdStyle, whiteSpace: 'nowrap', color: '#111', fontWeight: 600 }}>{a.name || a.ownerName || '-'}</td>
              <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{a.phone || a.ownerPhone || '-'}</td>
              <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{a.email || '-'}</td>
              <td style={{ ...tdStyle, minWidth: 300, whiteSpace: 'pre-wrap', color: '#374151', lineHeight: 1.6 }}>{a.message || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BookingTableDesktop({ bookings, onUpdate, onSend }: { bookings: Booking[]; onUpdate?: (b: Booking, action: 'cancel' | 'confirm') => void; onSend?: (b: Booking) => void }) {
  if (bookings.length === 0) {
    return <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody><tr><td style={{ textAlign: 'center', padding: 40, color: '#9ca3af', fontSize: 13 }}>예약 내역이 없습니다</td></tr></tbody></table>;
  }
  const thStyle: React.CSSProperties = { fontFamily: "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif", fontSize: 12, fontWeight: 600, letterSpacing: 0, color: '#9ca3af', textAlign: 'left', padding: '11px 16px', background: '#f8fafc', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' };
  const tdStyle: React.CSSProperties = { fontSize: 13, color: '#6b7280', padding: '13px 16px', borderBottom: '1px solid #e5e7eb', verticalAlign: 'middle', whiteSpace: 'nowrap' };
  const statusInfo = (s?: string) => s === 'paid' ? { t: '입금확정', bg: '#D6F5F1', c: '#12A79D' }
    : s === 'cancelled' ? { t: '취소됨', bg: '#fee2e2', c: '#dc2626' }
    : { t: '입금대기', bg: '#fef3c7', c: '#92400e' };
  const actBtn = (bg: string, c: string): React.CSSProperties => ({ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, border: 'none', background: bg, color: c, cursor: 'pointer', fontFamily: "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif" });
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={thStyle}>신청일시</th><th style={thStyle}>상태</th><th style={thStyle}>도착</th><th style={thStyle}>일정</th><th style={thStyle}>사이트</th><th style={thStyle}>인원</th>
          <th style={thStyle}>예약자</th><th style={thStyle}>연락처</th><th style={thStyle}>이메일</th><th style={thStyle}>발송</th><th style={thStyle}>반려견</th>
          <th style={thStyle}>접종</th><th style={thStyle}>금액</th><th style={{ ...thStyle, position: 'sticky', right: 0, zIndex: 3, boxShadow: '-6px 0 8px -6px rgba(0,0,0,0.12)' }}>관리</th>
        </tr>
      </thead>
      <tbody>
        {bookings.map((b, i) => {
          const st = statusInfo(b.status);
          const cancelled = b.status === 'cancelled';
          return (
          <tr key={b.id ?? i} style={cancelled ? { opacity: 0.5 } : undefined}>
            <td style={tdStyle}>{b.created_at ? new Date(b.created_at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'}</td>
            <td style={tdStyle}>
              <span style={{ fontSize: 10, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: st.bg, color: st.c }}>{st.t}</span>
              {(() => {
                const paidCard = !!b.payment_key;                       // 실제 카드결제 완료
                const cardIntent = !paidCard && b.pay_method === 'card'; // 카드 선택했으나 미완료(시도/이탈)
                const transfer = !paidCard && b.pay_method === 'transfer';
                let label: string | null = null, color = '#6b7280';
                if (paidCard) { label = '💳 카드결제'; color = '#12A79D'; }
                else if (cardIntent) { label = '💳 카드선택'; color = '#9ca3af'; }
                else if (transfer) { label = '🏦 계좌'; color = '#6b7280'; }
                return label ? <div style={{ fontSize: 10, fontWeight: 700, marginTop: 3, color }}>{label}</div> : null;
              })()}
            </td>
            <td style={tdStyle}>{b.status !== 'paid' ? <span style={{ fontSize: 11, color: '#9ca3af' }}>—</span>
              : b.checked_in_at
                ? <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 9999, background: '#D6F5F1', color: '#12A79D' }}>✓ {new Date(b.checked_in_at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                : <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 9999, background: '#fef3c7', color: '#C9560F' }}>미도착</span>}</td>
            <td style={tdStyle}><span style={{ fontSize: 10, padding: '3px 9px', borderRadius: 9999, fontWeight: 700, background: '#EDFAF8', color: '#0A5F59' }}>{b.booking_label || '-'}</span><div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{b.date_label || ''}</div></td>
            <td style={{ ...tdStyle, textDecoration: cancelled ? 'line-through' : 'none' }}>
              {b.site ? `${b.zone || ''} ${b.site}` : (b.booking_type === 'day' ? '관람권' : (b.zone || '관람권'))}
              {Array.isArray(b.tshirt_sizes) && b.tshirt_sizes.length > 0 && <div style={{ fontSize: 11, color: '#7c3aed', marginTop: 2, textDecoration: 'none' }}>+ 클래스 {b.tshirt_sizes.length}개</div>}
            </td>
            <td style={tdStyle}>{b.headcount != null ? `${b.headcount}인` : '-'}</td>
            <td style={tdStyle}>{b.name || '-'}</td>
            <td style={tdStyle}>{b.phone || '-'}</td>
            <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{b.email || <span style={{ color: '#d1d5db' }}>없음</span>}</td>
            <td style={tdStyle}>{b.ticket_sent_at
              ? <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 9999, background: '#D6F5F1', color: '#12A79D' }}>✓ 발송<br/>{new Date(b.ticket_sent_at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
              : (b.status === 'paid' ? <span style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af' }}>미발송</span> : <span style={{ color: '#d1d5db' }}>—</span>)}</td>
            <td style={tdStyle}>{b.pet_name ? `${b.pet_name} (${b.pet_breed || ''})` : '-'}</td>
            <td style={tdStyle}>{b.pet_vaccine === 'yes' ? '완료' : b.pet_vaccine === 'no' ? '미완료' : '-'}</td>
            <td style={{ ...tdStyle, fontWeight: 700, color: '#12A79D' }}>{b.amount != null ? `${b.amount.toLocaleString()}원` : '-'}</td>
            <td style={{ ...tdStyle, position: 'sticky', right: 0, background: '#fff', zIndex: 1, boxShadow: '-6px 0 8px -6px rgba(0,0,0,0.12)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                {onUpdate && !cancelled && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {b.status !== 'paid' && <button onClick={() => onUpdate(b, 'confirm')} style={actBtn('#D6F5F1', '#0A5F59')}>입금확정</button>}
                    {b.status === 'paid' && onSend && b.email && <button onClick={() => onSend(b)} style={actBtn(b.ticket_sent_at ? '#EDFAF8' : '#dbeafe', b.ticket_sent_at ? '#12A79D' : '#1d4ed8')}>{b.ticket_sent_at ? '✉ 재발송' : '✉ 메일발송'}</button>}
                    <button onClick={() => onUpdate(b, 'cancel')} style={actBtn('#fee2e2', '#dc2626')}>취소</button>
                  </div>
                )}
                {b.ticket_token && <a href={`/t/${b.ticket_token}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: '#2563eb', fontWeight: 700 }}>🎫 입장권 링크</a>}
                {cancelled && !b.ticket_token && <span style={{ fontSize: 11, color: '#9ca3af' }}>—</span>}
              </div>
            </td>
          </tr>
          );
        })}
      </tbody>
    </table>
  );
}


// ── 모바일 카드 ── 데스크톱 표와 같은 데이터·같은 버튼, 좁은 화면에서만 보인다(.adm-tbl/.adm-cards는 AdminNav 전역 스타일)
const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const card: React.CSSProperties = { padding: '14px 16px', borderTop: '1px solid #eef1f3' };
const pill = (bg: string, c: string): React.CSSProperties => ({ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: bg, color: c, whiteSpace: 'nowrap' });
const tel = (v?: string | null) => (v && v !== '-' ? <a href={`tel:${v.replace(/[^0-9+]/g, '')}`} style={{ color: '#0D7E76', textDecoration: 'none', fontWeight: 600 }}>{v}</a> : '-');
const Empty = ({ t }: { t: string }) => <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>{t}</div>;

export function AppTable(props: { apps: Application[]; short?: boolean; onReply?: (a: Application) => void }) {
  const { apps, onReply } = props;
  return (<>
    <div className="adm-tbl"><AppTableDesktop {...props} /></div>
    <div className="adm-cards">
      {apps.length === 0 ? <Empty t="신청 내역이 없습니다" /> : apps.map((a, i) => (
        <div key={a.id ?? i} style={{ ...card, background: a.replied_at ? '#fafafa' : undefined }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={pill(a.type === 'mateship' ? '#EDFAF8' : '#eff6ff', a.type === 'mateship' ? '#0A5F59' : '#1e40af')}>{a.type === 'mateship' ? '메이트쉽' : '교육'}</span>
            <b style={{ fontSize: 15, color: '#111827' }}>{appName(a)}</b>
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>{fmt(appDate(a))}</span>
          </div>
          <div style={{ fontSize: 14, color: '#374151', marginTop: 6, lineHeight: 1.5 }}>{a.course || a.message || a.petType || a.petName || '-'}</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: '#6b7280' }}>
            <span>{tel(appPhone(a))}{(a.region || a.ownerRegion) ? ` · ${a.region || a.ownerRegion}` : ''}</span>
            <ReplyCell a={a} onReply={onReply} />
          </div>
        </div>
      ))}
    </div>
  </>);
}

export function InquiryTable(props: { apps: Application[]; onReply?: (a: Application) => void }) {
  const { apps, onReply } = props;
  return (<>
    <div className="adm-tbl"><InquiryTableDesktop {...props} /></div>
    <div className="adm-cards">
      {apps.length === 0 ? <Empty t="문의 내역이 없습니다" /> : apps.map((a, i) => (
        <div key={a.id ?? i} style={{ ...card, background: a.replied_at ? '#fafafa' : undefined }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={pill('#fef3c7', '#92400e')}>{a.course || '문의'}</span>
            <b style={{ fontSize: 15, color: '#111827' }}>{appName(a)}</b>
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>{fmt(appDate(a))}</span>
          </div>
          <LongText text={a.message || '-'} />
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 8 }}>{tel(appPhone(a))}{a.email ? <> · <a href={`mailto:${a.email}`} style={{ color: '#0D7E76', textDecoration: 'none' }}>{a.email}</a></> : null}</div>
          {onReply && <div style={{ marginTop: 10 }}><ReplyCell a={a} onReply={onReply} /></div>}
        </div>
      ))}
    </div>
  </>);
}

export function BookingTable(props: { bookings: Booking[]; onUpdate?: (b: Booking, action: 'cancel' | 'confirm') => void; onSend?: (b: Booking) => void }) {
  const { bookings, onUpdate, onSend } = props;
  const st = (s?: string) => s === 'paid' ? pill('#D6F5F1', '#0A5F59') : s === 'cancelled' ? pill('#fee2e2', '#dc2626') : pill('#fef3c7', '#92400e');
  const stT = (s?: string) => s === 'paid' ? '입금확정' : s === 'cancelled' ? '취소됨' : '입금대기';
  const btn = (bg: string, c: string): React.CSSProperties => ({ flex: 1, fontSize: 13, fontWeight: 700, padding: '9px 0', borderRadius: 8, border: 'none', background: bg, color: c, cursor: 'pointer', fontFamily: 'inherit' });
  return (<>
    <div className="adm-tbl"><BookingTableDesktop {...props} /></div>
    <div className="adm-cards">
      {bookings.length === 0 ? <Empty t="예약 내역이 없습니다" /> : bookings.map((b, i) => {
        const cancelled = b.status === 'cancelled';
        const seat = b.site ? `${b.zone || ''} ${b.site}` : (b.booking_type === 'day' ? '관람권' : (b.zone || '관람권'));
        return (
          <div key={b.id ?? i} style={{ ...card, opacity: cancelled ? 0.55 : 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={st(b.status)}>{stT(b.status)}</span>
              {b.status === 'paid' && (b.checked_in_at ? <span style={pill('#D6F5F1', '#0A5F59')}>✓ 도착</span> : <span style={pill('#fff7ed', '#C9560F')}>미도착</span>)}
              <b style={{ fontSize: 15, color: '#111827' }}>{b.name || '-'}</b>
              <span style={{ marginLeft: 'auto', fontSize: 14, fontWeight: 800, color: '#0D7E76' }}>{b.amount != null ? `${b.amount.toLocaleString()}원` : ''}</span>
            </div>
            <div style={{ fontSize: 13, color: '#374151', marginTop: 6 }}>{b.booking_label || '-'}{b.date_label ? ` · ${b.date_label}` : ''} · {seat}{b.headcount != null ? ` · ${b.headcount}인` : ''}</div>
            <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>{tel(b.phone)}{b.pet_name ? ` · ${b.pet_name}${b.pet_breed ? `(${b.pet_breed})` : ''}` : ''}{b.created_at ? ` · ${fmt(b.created_at)} 신청` : ''}</div>
            {onUpdate && !cancelled && (
              <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                {b.status !== 'paid' && <button onClick={() => onUpdate(b, 'confirm')} style={btn('#D6F5F1', '#0A5F59')}>입금확정</button>}
                {b.status === 'paid' && onSend && b.email && <button onClick={() => onSend(b)} style={btn('#eff6ff', '#1d4ed8')}>{b.ticket_sent_at ? '입장권 재발송' : '입장권 메일'}</button>}
                <button onClick={() => onUpdate(b, 'cancel')} style={btn('#fef2f2', '#dc2626')}>취소</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  </>);
}

// 긴 문의는 4줄까지만 보이고 '전체 보기'로 펼친다
function LongText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 140 || text.split('\n').length > 4;
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', ...(long && !open ? { display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' } : {}) }}>{text}</div>
      {long && <button onClick={() => setOpen((v) => !v)} style={{ marginTop: 4, fontSize: 13, fontWeight: 700, color: '#0D7E76', background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit' }}>{open ? '접기' : '전체 보기'}</button>}
    </div>
  );
}
