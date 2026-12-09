'use client';

import { useEffect, useState } from 'react';

// 관리자 대시보드 '오늘 할 일' — 놓치면 민원이 되는 건만 모아 숫자로 보여준다. (2026-12-08 디벨롭 회의 P1)
type Row = Record<string, unknown>;
type Item = { key: string; label: string; sub: string; count: number; tab: string; tone: 'red' | 'amber' | 'teal' };

const DAY = 24 * 60 * 60 * 1000;
const s = (v: unknown) => String(v ?? '');

export default function TodayTodo({ onGo }: { onGo: (tab: string) => void }) {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    const get = (u: string): Promise<Row[]> => fetch(u).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    Promise.all([get('/api/bookings'), get('/api/data/members'), get('/api/data/proposals'), get('/api/data/applications')]).then(([bookings, members, proposals, apps]) => {
      const now = Date.now();
      const week = now - 7 * DAY;
      const in30 = now + 30 * DAY;
      const joinIssues = proposals.filter((p) => s(p.category) === '가입 확인 필요');
      const sendFails = proposals.filter((p) => s(p.category) === '발송 실패');
      // 답변 표시 기능 도입(2026-12-09) 이후 접수분만 — 예전 건은 처리 여부를 알 수 없어 제외
      const unreplied = apps.filter((a) => !a.replied_at && new Date(s(a.created_at || a.at)).getTime() >= new Date('2026-12-09T00:00:00+09:00').getTime());
      const unrepliedInq = unreplied.filter((a) => !(a.region || a.ownerRegion));
      const unpaid = bookings.filter((b) => s(b.status) === 'pending');
      const expiring = members.filter((m) => {
        if (s(m.status) !== 'active' || !m.expires_at) return false;
        const t = new Date(s(m.expires_at)).getTime();
        return t >= now && t <= in30;
      });
      const newProps = proposals.filter((p) => p.kind !== 'system' && new Date(s(p.created_at)).getTime() >= week);
      setItems([
        { key: 'fail', label: '메일·연결 실패', sub: '메일이 안 나갔거나 연결이 끊긴 기록 — 원인 해결 후 제안접수에서 삭제', count: sendFails.length, tab: 'proposals', tone: 'red' },
        { key: 'reply', label: '답변 안 한 문의·신청', sub: '연락 후 \'답변 완료\'를 눌러 주세요', count: unreplied.length, tab: unrepliedInq.length ? 'inquiries' : 'applications', tone: 'amber' },
        { key: 'join', label: '가입 확인 필요', sub: '결제 후 자동 등록이 멈춘 건 — 연락·처리 후 제안접수에서 삭제', count: joinIssues.length, tab: 'proposals', tone: 'red' },
        { key: 'unpaid', label: '입금·결제 대기 예약', sub: '입금 확인 또는 취소 처리', count: unpaid.length, tab: 'bookings', tone: 'amber' },
        { key: 'expire', label: '30일 안에 만료되는 회원', sub: '갱신 안내 대상', count: expiring.length, tab: 'members', tone: 'amber' },
        { key: 'props', label: '최근 7일 제안·혜택 건의', sub: '제휴 제안·회원 건의 확인', count: newProps.length, tab: 'proposals', tone: 'teal' },
      ]);
    });
  }, []);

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
    </div>
  );
}
