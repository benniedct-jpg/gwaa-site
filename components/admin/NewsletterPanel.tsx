'use client';

import { useEffect, useState } from 'react';

// 행사 소식 이메일 발송 — 동의한 구독자만. 테스트 1통 → 전체 발송 순서. (2026-12-08 코덱스 알림 회의)
export default function NewsletterPanel() {
  const [cnt, setCnt] = useState<{ consented: number; legacy: number } | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [testTo, setTestTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');

  useEffect(() => {
    fetch('/api/admin/newsletter').then((r) => (r.ok ? r.json() : null)).then(setCnt).catch(() => setCnt(null));
  }, []);

  const send = async (mode: 'test' | 'all') => {
    if (!subject.trim() || !body.trim()) { setResult('제목과 내용을 입력해 주세요.'); return; }
    if (mode === 'test' && !testTo.trim()) { setResult('테스트 받을 이메일을 입력해 주세요.'); return; }
    if (mode === 'all' && !confirm(`동의한 구독자 ${cnt?.consented ?? 0}명에게 이메일을 보낼까요?\n제목 앞에 (광고)가 자동으로 붙어요.`)) return;
    setBusy(true); setResult('');
    try {
      const r = await fetch('/api/admin/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject, body, ...(mode === 'test' ? { testTo } : {}) }) });
      const j = await r.json();
      if (!r.ok) setResult(`❌ ${j.error || '발송 실패'}`);
      else if (j.mode === 'test') setResult(j.sent ? `✅ 테스트 메일을 ${j.to}로 보냈어요.` : `❌ 테스트 발송 실패: ${j.reason || ''}`);
      else setResult(`✅ ${j.total}명 중 ${j.sent}명 발송${j.failed ? ` · 실패 ${j.failed}건` : ''}`);
    } catch { setResult('❌ 발송 중 오류가 났어요.'); }
    setBusy(false);
  };

  const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, color: '#111', boxSizing: 'border-box', fontFamily: 'inherit' };
  const btn = (primary: boolean): React.CSSProperties => ({ padding: '10px 18px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1, fontFamily: 'inherit', border: primary ? 'none' : '1.5px solid #e5e7eb', background: primary ? '#12A79D' : '#fff', color: primary ? '#fff' : '#374151' });

  return (
    <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '20px 22px', marginTop: 24 }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#111' }}>행사 소식 이메일</div>
      <div style={{ fontSize: 12.5, color: '#6b7280', margin: '4px 0 14px', lineHeight: 1.6 }}>
        동의한 구독자 <b style={{ color: '#0D7E76' }}>{cnt ? cnt.consented : '…'}명</b>에게만 보내요.
        {cnt && cnt.legacy > 0 && <> 동의 이력이 없는 예전 구독자 {cnt.legacy}명은 발송에서 빠져요(사이트에서 다시 동의하면 포함).</>}
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="제목 (예: 2027 원주 반려동물 문화행사 참가 신청이 열렸어요)" style={inp} maxLength={80} />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={'내용 — 줄을 한 줄 비우면 문단이 나뉘어요. 링크는 https://로 쓰면 눌러져요.\n수신거부 링크와 협회 정보는 자동으로 붙어요.'} rows={7} style={{ ...inp, resize: 'vertical' }} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="테스트 받을 이메일" style={{ ...inp, width: 240 }} />
          <button onClick={() => send('test')} disabled={busy} style={btn(false)}>테스트 1통</button>
          <button onClick={() => send('all')} disabled={busy || !cnt?.consented} style={btn(true)}>전체 발송</button>
        </div>
        {result && <div style={{ fontSize: 12.5, fontWeight: 600, color: result.startsWith('✅') ? '#0A5F59' : '#dc2626' }}>{result}</div>}
        <div style={{ fontSize: 11.5, color: '#9ca3af', lineHeight: 1.7 }}>※ 광고성 정보라 제목 앞에 (광고)가 자동으로 붙고, 밤 9시~아침 8시에는 전체 발송이 막혀요.</div>
      </div>
    </div>
  );
}
