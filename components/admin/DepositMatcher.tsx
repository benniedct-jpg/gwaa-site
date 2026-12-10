'use client';

import { useMemo, useState } from 'react';
import type { Booking } from './shared';

// 입금 확인 도우미 — 은행 앱 입금내역을 붙여넣으면 입금 대기 예약과 금액·이름으로 맞춰 준다.
// 붙여넣은 내용은 이 화면 안에서만 쓰고 저장·전송하지 않는다. 확정은 기존 [입금확정] 확인창을 그대로 거친다.
type Match = { b: Booking; line: string; sure: boolean };

// 잔액·잔고 뒤 숫자는 버리고, 날짜·시각(12.10 / 14:02 / 2026-12-10)은 금액으로 보지 않는다
const amountsIn = (line: string) => line.replace(/(잔액|잔고|누계|balance).*$/i, '')
  .replace(/\d{2,4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./]\d{1,2}|\d{1,2}:\d{2}(:\d{2})?/g, ' ')
  .match(/\d{1,3}(?:,\d{3})+|\d{4,}/g)?.map((v) => Number(v.replace(/,/g, ''))) ?? [];
const nameKey = (v?: string | null) => String(v ?? '').split('/')[0].replace(/\s/g, '');

export function matchDeposits(text: string, pending: Booking[]): { matches: Match[]; unmatchedLines: string[] } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => amountsIn(l).length > 0);
  const used = new Set<number>(); const matches: Match[] = []; const hit = new Set<number>();
  // 1차: 금액+이름 일치 → 2차: 금액만 일치(그 금액의 대기 예약이 1건뿐일 때만)
  for (const sure of [true, false]) {
    lines.forEach((line, li) => {
      if (hit.has(li)) return;
      const amts = amountsIn(line); const flat = line.replace(/\s/g, '');
      if (amts.length !== 1) return; // 금액이 둘 이상이면 어느 쪽인지 모르므로 사람이 확인
      // 후보는 이미 매칭된 예약도 포함해 센다 — 같은 이름·금액이 둘 이상이면 자동으로 고르지 않는다
      const cands = pending.filter((b) => b.amount != null && Number(b.amount) === amts[0]);
      const named = cands.filter((b) => nameKey(b.name).length >= 2 && flat.includes(nameKey(b.name)));
      const pool = sure ? named : (named.length === 0 ? cands : []);
      const pick = pool.length === 1 && !used.has(Number(pool[0].id)) ? pool[0] : undefined;
      if (pick) { used.add(Number(pick.id)); hit.add(li); matches.push({ b: pick, line, sure }); }
    });
  }
  return { matches, unmatchedLines: lines.filter((_, i) => !hit.has(i)) };
}

export default function DepositMatcher({ pending, onConfirm }: { pending: Booking[]; onConfirm: (b: Booking) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const res = useMemo(() => (text.trim() ? matchDeposits(text, pending) : null), [text, pending]);
  if (!pending.length) return null;
  const chip: React.CSSProperties = { fontSize: 13, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' };
  return (
    <div style={{ background: '#fff', border: '1px solid #e8ecef', borderRadius: 14, marginBottom: 20, overflow: 'hidden' }}>
      <button onClick={() => setOpen((v) => !v)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 20px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
        <span><b style={{ fontSize: 15, color: '#111827' }}>입금 확인 도우미</b><span style={{ fontSize: 13, color: '#6b7280', marginLeft: 8 }}>입금 대기 {pending.length}건 · 은행 입금내역을 붙여넣으면 맞춰 드려요</span></span>
        <span style={{ fontSize: 13, color: '#6b7280' }}>{open ? '접기 ▲' : '열기 ▼'}</span>
      </button>
      {open && (
        <div style={{ padding: '0 20px 18px' }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={'은행 앱에서 입금내역을 복사해 붙여넣어 주세요.\n예) 12.10 14:02 홍길동 55,000원'}
            style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #e5e7eb', borderRadius: 10, padding: 12, fontSize: 16, fontFamily: 'inherit', lineHeight: 1.6, resize: 'vertical' }} />
          <div style={{ fontSize: 12, color: '#6b7280', margin: '6px 0 12px' }}>붙여넣은 내용은 이 화면에서만 쓰이고 저장·전송되지 않아요. 확정할 때마다 확인창이 한 번 더 떠요.</div>
          {res && (
            <>
              {res.matches.length === 0 && <div style={{ fontSize: 14, color: '#92400e' }}>맞는 예약을 찾지 못했어요. 금액과 입금자명을 확인해 주세요.</div>}
              {res.matches.map(({ b, line, sure }) => (
                <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid #f3f4f6', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 999, background: sure ? '#dcfce7' : '#fffbeb', color: sure ? '#166534' : '#92400e' }}>{sure ? '금액·이름 일치' : '금액만 일치 — 이름 확인'}</span>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: 14, color: '#111827' }}><b>#{b.id} {b.name}</b> · {Number(b.amount).toLocaleString()}원 · {b.booking_label || ''}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>입금내역: {line}</div>
                  </div>
                  <button onClick={() => onConfirm(b)} style={{ ...chip, background: '#D6F5F1', color: '#0A5F59' }}>입금확정</button>
                </div>
              ))}
              {res.unmatchedLines.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 12.5, color: '#6b7280' }}>맞는 예약이 없는 입금 {res.unmatchedLines.length}건: {res.unmatchedLines.slice(0, 3).join(' / ')}{res.unmatchedLines.length > 3 ? ' …' : ''}</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
