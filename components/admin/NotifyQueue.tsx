'use client';

import { useEffect, useState } from 'react';

// 관리자 '행사 안내 자동 발송' — 시스템이 알아서 보낸(또는 보류한) 안내 현황. (2026-12-09)
type Row = { id: number; kind: string; channel: string; event_id: string; phone: string; name: string; status: string; attempts: number; last_error: string | null; sent_at: string | null; created_at: string };

const KIND: Record<string, string> = { receipt: '신청 접수', confirmed: '신청 확정', day_before: '행사 전날', open: '모집 오픈 문자', renew: '회원 갱신 안내' };
const STATUS: Record<string, [string, string, string]> = {
  sent: ['발송', '#f0fdf4', '#166534'], queued: ['대기', '#EDFAF8', '#0D7E76'], held: ['보류', '#fffbeb', '#92400e'],
  failed: ['재시도 중', '#fffbeb', '#92400e'], dead: ['실패', '#fef2f2', '#b91c1c'], skipped: ['생략', '#f9fafb', '#6b7280'], expired: ['기한 지남', '#f9fafb', '#6b7280'],
};

export default function NotifyQueue({ compact = false, onMore }: { compact?: boolean; onMore?: () => void }) {
  const [data, setData] = useState<{ mode: string; rows: Row[] } | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    fetch('/api/admin/notify-queue', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setErr('불러오지 못했어요.'));
  }, []);

  if (compact) {
    const rows = data?.rows ?? [];
    const cnt = (st: string[]) => rows.filter((r) => st.includes(r.status)).length;
    const sent = cnt(['sent']), wait = cnt(['queued', 'held', 'failed']), dead = cnt(['dead']);
    return (
      <button onClick={onMore} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: '#fff', border: `1px solid ${dead ? '#fca5a5' : '#e8ecef'}`, borderRadius: 14, padding: '12px 20px', marginBottom: 20, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
        <span style={{ fontSize: 14, color: '#374151' }}>
          <b style={{ color: '#111827' }}>행사 안내 자동 발송</b>
          <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 700, color: data?.mode === 'live' ? '#0D7E76' : '#92400e' }}>{!data ? '' : data.mode === 'live' ? '켜짐' : '점검 모드'}</span>
          <span style={{ marginLeft: 10, color: '#6b7280' }}>{err ? '불러오지 못함' : !data ? '불러오는 중…' : `최근 발송 ${sent} · 대기 ${wait}${dead ? ` · 실패 ${dead}` : ''}`}</span>
        </span>
        <span style={{ fontSize: 13, color: '#6b7280', whiteSpace: 'nowrap' }}>자세히 ›</span>
      </button>
    );
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e8ecef', borderRadius: 14, padding: '18px 20px', marginBottom: 20 }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#111', marginBottom: 4 }}>
        행사 안내 자동 발송 {data && <span style={{ fontSize: 12, fontWeight: 700, color: data.mode === 'live' ? '#0D7E76' : '#92400e' }}>· {data.mode === 'live' ? '실제 발송 중' : '점검 모드(실제 발송 안 함)'}</span>}
      </div>
      <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 12, lineHeight: 1.6 }}>신청 접수·확정은 바로, 행사 전날 안내는 전날 아침 7시 반 이후, 모집 오픈 문자는 행사에 신청 링크가 생기면 알림 신청자에게 자동으로 나가요. 행사 전날 안내에는 행사 편집의 &lsquo;준비물&rsquo;이 꼭 있어야 해요.</div>
      {err ? <div style={{ fontSize: 13, color: '#b91c1c' }}>{err}</div> : !data ? <div style={{ fontSize: 13, color: '#9ca3af' }}>불러오는 중…</div> : !data.rows.length ? (
        <div style={{ fontSize: 13, color: '#9ca3af' }}>아직 보낸 안내가 없어요.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead><tr style={{ color: '#6b7280', textAlign: 'left' }}><th style={{ padding: 6 }}>종류</th><th style={{ padding: 6 }}>받는 분</th><th style={{ padding: 6 }}>상태</th><th style={{ padding: 6 }}>메모</th><th style={{ padding: 6 }}>시각</th></tr></thead>
            <tbody>
              {data.rows.map((r) => {
                const [label, bg, fg] = STATUS[r.status] ?? [r.status, '#f9fafb', '#6b7280'];
                return (
                  <tr key={r.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                    <td style={{ padding: 6, whiteSpace: 'nowrap' }}>{KIND[r.kind] ?? r.kind}</td>
                    <td style={{ padding: 6, whiteSpace: 'nowrap' }}>{r.name} · {r.phone}</td>
                    <td style={{ padding: 6 }}><span style={{ background: bg, color: fg, borderRadius: 999, padding: '2px 8px', fontWeight: 700, whiteSpace: 'nowrap' }}>{label}</span></td>
                    <td style={{ padding: 6, color: '#6b7280', wordBreak: 'keep-all' }}>{r.last_error ?? ''}</td>
                    <td style={{ padding: 6, color: '#9ca3af', whiteSpace: 'nowrap' }}>{new Date(r.sent_at ?? r.created_at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
