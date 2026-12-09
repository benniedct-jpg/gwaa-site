'use client';

import type { EventCard } from '@/types';
import { ddayFrom, effectiveStatus, pickFlagship } from '@/lib/eventStatus';

// 대시보드 '다가오는 행사' — 가장 가까운 행사 1개와 자동 안내 준비 상태(빠진 칸)를 한눈에.
type B = { event_id?: number | null; status?: string };

export default function NextEventCard({ events, bookings, onGo }: { events: EventCard[]; bookings: B[]; onGo: (tab: string) => void }) {
  const list = events.map((e) => ({ ...e, startDate: e.startDate ?? null, endDate: e.endDate ?? null }));
  const ev = pickFlagship(list);
  const box: React.CSSProperties = { background: '#fff', border: '1px solid #e8ecef', borderRadius: 14, padding: '18px 20px', marginBottom: 20 };

  if (!ev) {
    return (
      <div style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>다가오는 행사가 없어요</div>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>새 행사를 등록하면 신청 안내가 자동으로 준비돼요.</div>
        </div>
        <button onClick={() => onGo('events')} style={{ fontSize: 14, fontWeight: 700, color: '#fff', background: '#12A79D', border: 'none', borderRadius: 10, padding: '10px 16px', cursor: 'pointer', fontFamily: 'inherit' }}>+ 행사 만들기</button>
      </div>
    );
  }

  const dd = ddayFrom(ev);
  const st = effectiveStatus(ev);
  const mine = bookings.filter((b) => Number(b.event_id) === Number(ev.id));
  const paid = mine.filter((b) => b.status === 'paid').length;
  const pending = mine.filter((b) => b.status === 'pending').length;
  const checks: [string, boolean][] = [
    ['날짜 표기', !!ev.date?.trim()], ['시작·종료일', !!ev.startDate && !!ev.endDate], ['장소', !!ev.loc?.trim()],
    ['준비물', !!ev.prepItems?.trim()], ['신청 링크', !!ev.link?.trim()],
  ];
  const missing = checks.filter(([, ok]) => !ok).map(([k]) => k);

  return (
    <div style={box}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#0D7E76' }}>{st === 'live' ? '진행 중' : dd != null ? (dd === 0 ? '오늘' : `D-${dd}`) : '예정'} · 다가오는 행사</div>
          <div style={{ fontSize: 17, fontWeight: 800, color: '#111827', marginTop: 4, wordBreak: 'keep-all' }}>{ev.title}</div>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{ev.date || '날짜 미정'}{ev.loc ? ` · ${ev.loc}` : ''}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => onGo('bookings')} style={{ fontSize: 13, fontWeight: 700, color: '#0D7E76', background: '#EDFAF8', border: 'none', borderRadius: 10, padding: '9px 14px', cursor: 'pointer', fontFamily: 'inherit' }}>신청 {paid}명 확정{pending ? ` · 입금 대기 ${pending}` : ''}</button>
          <button onClick={() => onGo('events')} style={{ fontSize: 13, color: '#374151', background: '#fff', border: '1px solid #e8ecef', borderRadius: 10, padding: '9px 14px', cursor: 'pointer', fontFamily: 'inherit' }}>행사 수정</button>
        </div>
      </div>
      <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #eef1f3', fontSize: 13, color: missing.length ? '#92400e' : '#166534' }}>
        {missing.length
          ? <>자동 안내 준비: <b>{missing.join(', ')}</b> 칸이 비어 있어요. 채우면 신청·전날 안내가 자동으로 나가요.</>
          : <>✓ 자동 안내 준비 완료 — 신청 접수·확정·전날 안내가 알아서 나가요.</>}
      </div>
    </div>
  );
}
