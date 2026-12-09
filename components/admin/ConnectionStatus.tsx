'use client';

import { useCallback, useEffect, useState } from 'react';

// 관리자 대시보드 '연결 상태' — 메일·문자·알림톡·결제가 운영에서 살아 있는지. (2026-12-09 메일 비밀값 누락 사고 후 추가)
type Check = { key: string; label: string; ok: boolean; detail: string };

export default function ConnectionStatus({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [err, setErr] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    setErr('');
    fetch('/api/admin/health', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => setChecks(j.checks))
      .catch(() => setErr('점검 결과를 불러오지 못했어요.'));
  }, []);
  useEffect(load, [load]);

  const test = async () => {
    if (!to.trim()) { setMsg('테스트 받을 이메일을 입력해 주세요.'); return; }
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/admin/health', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to }) });
      const j = await r.json();
      setMsg(j.sent ? `✅ ${to}로 보냈어요. 받은편지함(스팸함 포함)을 확인해 주세요.` : `❌ 실패: ${j.reason || j.error || ''}`);
    } catch { setMsg('❌ 발송 중 오류가 났어요.'); }
    setBusy(false);
  };

  const bad = checks?.filter((c) => !c.ok).length ?? 0;

  // 정상일 때는 한 줄로 접는다(문제가 있으면 자동으로 펼침)
  if (compact && !open && !bad && !err) {
    return (
      <button onClick={() => setOpen(true)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', border: '1px solid #e8ecef', borderRadius: 14, padding: '12px 20px', marginBottom: 20, cursor: 'pointer', fontFamily: 'inherit' }}>
        <span style={{ fontSize: 14, color: '#374151' }}><span style={{ color: '#16a34a', marginRight: 8 }}>●</span>{checks ? '메일·문자·알림톡·결제 연결 정상' : '연결 점검 중…'}</span>
        <span style={{ fontSize: 13, color: '#6b7280' }}>자세히 ›</span>
      </button>
    );
  }

  return (
    <div style={{ background: '#fff', border: `1px solid ${bad ? '#fca5a5' : '#e8ecef'}`, borderRadius: 14, padding: '18px 20px', marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: '#111' }}>연결 상태 {checks && (bad ? <span style={{ color: '#b91c1c' }}>· 문제 {bad}건</span> : <span style={{ color: '#0D7E76' }}>· 정상</span>)}</div>
        <button onClick={load} style={{ fontSize: 12, fontWeight: 700, color: '#0D7E76', background: '#EDFAF8', border: 'none', borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>다시 점검</button>
      </div>
      {err ? <div style={{ fontSize: 13, color: '#b91c1c' }}>{err}</div> : !checks ? (
        <div style={{ fontSize: 13, color: '#9ca3af' }}>점검 중…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
          {checks.map((c) => (
            <div key={c.key} style={{ background: c.ok ? '#f0fdf4' : '#fef2f2', borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: c.ok ? '#166534' : '#b91c1c' }}>{c.ok ? '● ' : '✕ '}{c.label}</div>
              <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2, wordBreak: 'keep-all' }}>{c.detail}</div>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12, alignItems: 'center' }}>
        <input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="테스트 메일 받을 주소"
          style={{ flex: '1 1 200px', fontSize: 13, padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontFamily: 'inherit' }} />
        <button onClick={test} disabled={busy} style={{ fontSize: 13, fontWeight: 700, color: '#fff', background: '#12A79D', border: 'none', borderRadius: 8, padding: '9px 14px', cursor: 'pointer', fontFamily: 'inherit', opacity: busy ? 0.6 : 1 }}>{busy ? '보내는 중…' : '메일 테스트 1통'}</button>
      </div>
      {msg && <div style={{ fontSize: 12.5, marginTop: 8, color: msg.startsWith('✅') ? '#0D7E76' : '#b91c1c' }}>{msg}</div>}
    </div>
  );
}
