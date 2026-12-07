'use client';

import { useState } from 'react';

// 회원 혜택 건의 — DB 스키마를 건드리지 않도록 proposals(kind='mateship', category='혜택 건의')에 저장.
// 관리자 '제안접수' 탭에서 '혜택 건의' 배지로 구분된다.
export default function BenefitSuggest() {
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    if (message.trim().length < 2) { setError('원하는 혜택을 적어 주세요.'); return; }
    setState('sending');
    try {
      const res = await fetch('/api/data/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'mateship',
          category: '혜택 건의',
          name: name.trim() || '익명',
          contact: contact.trim(),
          message: `[혜택 건의] ${message.trim()}`,
          created_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || '전송에 실패했어요. 잠시 후 다시 시도해 주세요.');
      }
      setState('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : '전송에 실패했어요. 잠시 후 다시 시도해 주세요.');
      setState('idle');
    }
  };

  const input: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, color: '#111', background: '#fff', outline: 'none', boxSizing: 'border-box' };

  return (
    <div style={{ marginTop: 16, background: '#edfaf8', border: '1.5px solid #c7eee9', borderRadius: 14, padding: '22px 24px' }}>
      <div style={{ fontSize: 28, marginBottom: 8 }}>💌</div>
      <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0b5e58', marginBottom: 6 }}>이런 혜택이 있으면 좋겠어요</h3>
      <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 14, wordBreak: 'keep-all' }}>
        자주 가는 동물병원, 미용실, 반려견 동반 카페처럼 회원 혜택으로 있었으면 하는 곳을 알려 주세요. 협회가 모아서 제휴를 추진해요.
      </p>
      {state === 'done' ? (
        <p style={{ fontSize: 14, fontWeight: 700, color: '#0b5e58' }}>✓ 건의가 접수됐어요. 고마워요!</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} placeholder="예) 원주 ○○동물병원 진료비 할인, 춘천 반려견 동반 카페" style={{ ...input, resize: 'vertical', minHeight: 80 }} aria-label="원하는 혜택" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="이름 (선택)" style={input} aria-label="이름 (선택)" />
            <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={40} placeholder="연락처 (답변을 원하면)" style={input} aria-label="연락처 (선택)" />
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.5 }}>연락처는 건의 내용에 답변드릴 때만 써요.</p>
          {error && <p role="alert" style={{ fontSize: 13, color: '#dc2626' }}>{error}</p>}
          <button onClick={submit} disabled={state === 'sending'} style={{ justifySelf: 'start', padding: '11px 20px', borderRadius: 9999, background: '#0b5e58', color: '#fff', fontSize: 13, fontWeight: 700, border: 'none', cursor: state === 'sending' ? 'default' : 'pointer', opacity: state === 'sending' ? 0.6 : 1 }}>
            {state === 'sending' ? '보내는 중…' : '혜택 건의하기 →'}
          </button>
        </div>
      )}
    </div>
  );
}
