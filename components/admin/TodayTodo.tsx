'use client';

import { useEffect, useRef, useState } from 'react';

// 관리자 대시보드 '오늘 할 일' — 놓치면 민원이 되는 건만 모아 숫자로 보여준다. (2026-12-08 디벨롭 회의 P1)
type Row = Record<string, unknown>;
type Item = { key: string; label: string; sub: string; count: number; tab: string; tone: 'red' | 'amber' | 'teal' };

const DAY = 24 * 60 * 60 * 1000;
const s = (v: unknown) => String(v ?? '');

export default function TodayTodo({ onGo, onChanged }: { onGo: (tab: string) => void; onChanged?: () => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [quick, setQuick] = useState<{ replies: Row[]; unpaid: Row[] }>({ replies: [], unpaid: [] });
  const [busy, setBusy] = useState<string>('');
  const [msg, setMsg] = useState<string>('');
  const [tick, setTick] = useState(0);
  const lock = useRef(false); // 같은 순간 두 번 눌러도 요청은 한 번만

  // 오늘 화면에서 바로 처리 — 답변 완료 표시, 입금 확정·취소(같은 API·같은 확인창)
  const markReplied = async (a: Row) => {
    if (lock.current) return; lock.current = true;
    setBusy(`r${a.id}`); setMsg('');
    const r = await fetch('/api/admin/applications/replied', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: a.id, replied: true }) }).catch(() => null);
    setBusy(''); lock.current = false; if (!r?.ok) { setMsg('저장하지 못했어요'); return; }
    setTick((t) => t + 1); onChanged?.();
  };
  const updateBooking = async (b: Row, action: 'confirm' | 'cancel') => {
    if (lock.current) return;
    // 확인창에 예약을 알아볼 정보를 모두 — 동명이인 오처리 방지
    const seat = s(b.site) ? `${s(b.zone)} ${s(b.site)}`.trim() : '';
    const detail = [
      `예약 #${s(b.id)} · ${s(b.name) || '이름 없음'}${s(b.phone) ? ` (끝번호 ${s(b.phone).replace(/\D/g, '').slice(-4)})` : ''}`,
      `${s(b.booking_label) || '상품 미표기'}${s(b.date_label) ? ` · ${s(b.date_label)}` : ''}${seat ? ` · ${seat}` : ''}`,
      `금액 ${Number(b.amount || 0).toLocaleString()}원 · 신청 ${s(b.created_at).slice(0, 10) || '-'}`,
    ].join('\n');
    const ask = action === 'confirm'
      ? `이 예약의 입금을 확정할까요?\n\n${detail}\n\n${s(b.email) ? `입장권 메일이 ${s(b.email)}(으)로 나가요.` : '이메일이 없어 입장권 메일은 나가지 않아요.'}`
      : `이 예약을 취소할까요?\n\n${detail}\n\n${seat ? `${seat} 자리는 취소 즉시 다른 분이 예약할 수 있게 열려요.` : '취소 후 되돌리려면 예약·입금 화면에서 처리해야 해요.'}`;
    if (!confirm(ask)) return;
    lock.current = true; setBusy(`b${b.id}`); setMsg('');
    const r = await fetch('/api/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, action }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(''); lock.current = false;
    if (!r?.ok || !j.ok) { setMsg(`처리 실패: ${j.error || '연결 오류'} — 예약·입금 화면에서 상태를 확인해 주세요`); setTick((t) => t + 1); return; }
    if (action === 'confirm' && j.mail && !j.mail.sent) setMsg(`#${s(b.id)} 입금확정됨. 입장권 메일은 못 보냈어요(${j.mail.reason || '원인 미상'}) — 예약·입금 화면에서 [메일발송]으로 다시 보내 주세요`);
    setTick((t) => t + 1); onChanged?.();
  };

  useEffect(() => {
    const get = (u: string): Promise<Row[]> => fetch(u).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    Promise.all([get('/api/bookings'), get('/api/data/members'), get('/api/data/proposals'), get('/api/data/applications')]).then(([bookings, members, proposals, apps]) => {
      const now = Date.now();
      const week = now - 7 * DAY;
      const in30 = now + 30 * DAY;
      const joinIssues = proposals.filter((p) => s(p.category) === '가입 확인 필요');
      const sendFails = proposals.filter((p) => s(p.category) === '발송 실패');
      // 답변 표시 기능 도입일(2026-12-09) 이후 접수분 전체 — '오늘'이 아니라 고정 기준일(예전 건은 처리 여부를 알 수 없어 제외)
      const unreplied = apps.filter((a) => !a.replied_at && new Date(s(a.created_at || a.at)).getTime() >= new Date('2026-12-09T00:00:00+09:00').getTime());
      const unrepliedInq = unreplied.filter((a) => !(a.region || a.ownerRegion));
      const unpaid = bookings.filter((b) => s(b.status) === 'pending');
      const expiring = members.filter((m) => {
        if (s(m.status) !== 'active' || !m.expires_at) return false;
        const t = new Date(s(m.expires_at)).getTime();
        return t >= now && t <= in30;
      });
      const newProps = proposals.filter((p) => p.kind !== 'system' && new Date(s(p.created_at)).getTime() >= week);
      const newest = (a: Row, b: Row) => s(b.created_at).localeCompare(s(a.created_at));
      setQuick({ replies: [...unreplied].sort(newest).slice(0, 5), unpaid: [...unpaid].sort(newest).slice(0, 5) });
      setItems([
        { key: 'fail', label: '메일·연결 실패', sub: '메일이 안 나갔거나 연결이 끊긴 기록 — 원인 해결 후 제안접수에서 삭제', count: sendFails.length, tab: 'proposals', tone: 'red' },
        { key: 'reply', label: '답변 안 한 문의·신청', sub: '연락 후 \'답변 완료\'를 눌러 주세요', count: unreplied.length, tab: unrepliedInq.length ? 'inquiries' : 'applications', tone: 'amber' },
        { key: 'join', label: '가입 확인 필요', sub: '결제 후 자동 등록이 멈춘 건 — 연락·처리 후 제안접수에서 삭제', count: joinIssues.length, tab: 'proposals', tone: 'red' },
        { key: 'unpaid', label: '입금·결제 대기 예약', sub: '입금 확인 또는 취소 처리', count: unpaid.length, tab: 'bookings', tone: 'amber' },
        { key: 'expire', label: '30일 안에 만료되는 회원', sub: '갱신 안내 대상', count: expiring.length, tab: 'members', tone: 'amber' },
        { key: 'props', label: '최근 7일 제안·혜택 건의', sub: '제휴 제안·회원 건의 확인', count: newProps.length, tab: 'proposals', tone: 'teal' },
      ]);
    });
  }, [tick]);

  const color = { red: ['#fef2f2', '#b91c1c'], amber: ['#fffbeb', '#92400e'], teal: ['#EDFAF8', '#0D7E76'] } as const;

  return (
    <div style={{ background: '#fff', border: '1px solid #e8ecef', borderRadius: 14, padding: '18px 20px', marginBottom: 20 }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#111827', marginBottom: 12 }}>처리할 일</div>
      {!items ? (
        <div style={{ fontSize: 13, color: '#9ca3af' }}>불러오는 중…</div>
      ) : items.every((i) => i.count === 0) ? (
        <div style={{ fontSize: 13, color: '#0D7E76', fontWeight: 700 }}>✓ 지금 처리할 건이 없어요.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
          {items.filter((i) => i.count > 0).map((i) => {
            const [bg, fg] = i.count ? color[i.tone] : ['#f9fafb', '#9ca3af'];
            return (
              <button key={i.key} onClick={() => onGo(i.tab)} disabled={!i.count}
                style={{ textAlign: 'left', background: bg, border: 'none', borderRadius: 10, padding: '12px 14px', cursor: i.count ? 'pointer' : 'default', fontFamily: 'inherit' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontSize: 24, fontWeight: 800, color: fg }}>{i.count}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: fg }}>{i.label}</span>
                </div>
                <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2 }}>{i.sub}</div>
              </button>
            );
          })}
        </div>
      )}
      {(quick.replies.length > 0 || quick.unpaid.length > 0) && (
        <div style={{ marginTop: 14, borderTop: '1px solid #eef1f3', paddingTop: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#374151', marginBottom: 6 }}>바로 처리</div>
          {quick.replies.map((a) => (
            <div key={`r${a.id}`} style={rowStyle}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 14, color: '#111827' }}><b>{s(a.name || a.ownerName) || '-'}</b> <span style={{ fontSize: 12, color: '#9ca3af' }}>{(a.region || a.ownerRegion) ? '신청' : '문의'}</span></div>
                <div style={{ fontSize: 12.5, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s(a.course || a.message) || '내용 없음'}</div>
              </div>
              {s(a.phone) && <a href={`tel:${s(a.phone).replace(/[^0-9+]/g, '')}`} style={linkBtn}>전화</a>}
              <button disabled={!!busy} onClick={() => markReplied(a)} style={actBtn('#f0fdf4', '#166534')}>{busy === `r${a.id}` ? '저장 중…' : '답변 완료'}</button>
            </div>
          ))}
          {quick.unpaid.map((b) => (
            <div key={`b${b.id}`} style={rowStyle}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 14, color: '#111827' }}><b>{s(b.name) || '-'}</b> <span style={{ fontSize: 12, color: '#9ca3af' }}>#{s(b.id)} · 입금 대기 · {Number(b.amount || 0).toLocaleString()}원</span></div>
                <div style={{ fontSize: 12.5, color: '#6b7280' }}>{s(b.booking_label)}{s(b.date_label) ? ` · ${s(b.date_label)}` : ''}{s(b.site) ? ` · ${s(b.zone)} ${s(b.site)}` : ''}{b.pay_method === 'transfer' ? ' · 계좌이체' : b.pay_method === 'card' ? ' · 카드 미완료' : ''}</div>
              </div>
              <button disabled={!!busy} onClick={() => updateBooking(b, 'confirm')} style={actBtn('#D6F5F1', '#0A5F59')}>입금확정</button>
              <button disabled={!!busy} onClick={() => updateBooking(b, 'cancel')} style={actBtn('#fef2f2', '#dc2626')}>취소</button>
            </div>
          ))}
          {msg && <div style={{ fontSize: 12.5, color: '#b91c1c', marginTop: 6 }}>{msg}</div>}
        </div>
      )}
    </div>
  );
}

const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '9px 0', borderTop: '1px solid #f3f4f6' };
const actBtn = (bg: string, c: string): React.CSSProperties => ({ fontSize: 13, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: 'none', background: bg, color: c, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' });
const linkBtn: React.CSSProperties = { fontSize: 13, fontWeight: 700, padding: '7px 10px', borderRadius: 8, color: '#0D7E76', background: '#EDFAF8', textDecoration: 'none', whiteSpace: 'nowrap' };
