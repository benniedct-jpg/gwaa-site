'use client';

import { useState } from 'react';
import Link from 'next/link';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const TEAL_DK = '#0D7E76';

export default function UnsubscribeClient() {
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    const digits = phone.replace(/\D/g, '');
    if (!/^01\d{8,9}$/.test(digits)) { setErr('휴대폰 번호를 확인해 주세요. (예: 010-1234-5678)'); return; }
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/alerts/unsubscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: digits }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error || '처리에 실패했어요. 잠시 후 다시 시도해 주세요.');
      } else {
        setDone(true);
      }
    } catch {
      setErr('처리에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }
    setBusy(false);
  };

  return (
    <main style={{ fontFamily: MONO, background: '#f8fafb', minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 20px' }}>
      <div style={{ width: '100%', maxWidth: 440, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 16, padding: '30px 28px' }}>
        {done ? (
          <>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#111', wordBreak: 'keep-all' }}>수신거부가 완료되었어요</div>
            <p style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.7, margin: '8px 0 18px', wordBreak: 'keep-all' }}>
              앞으로 GWAA 행사 소식 문자를 보내드리지 않아요. 그동안 함께해 주셔서 감사합니다. 🐾
              다시 받고 싶어지면 언제든 행사 페이지에서 신청할 수 있어요.
            </p>
            <Link href="/" style={{ display: 'inline-flex', padding: '11px 20px', borderRadius: 10, background: TEAL_DK, color: '#fff', fontSize: 13.5, fontWeight: 800, textDecoration: 'none' }}>
              홈으로
            </Link>
          </>
        ) : (
          <>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#111', wordBreak: 'keep-all' }}>행사 소식 문자 수신거부</div>
            <p style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.7, margin: '8px 0 16px', wordBreak: 'keep-all' }}>
              문자를 받던 휴대폰 번호를 입력하면 GWAA 행사 소식 발송을 바로 중단합니다.
            </p>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="휴대폰 번호"
              inputMode="numeric"
              style={{ width: '100%', padding: '12px 14px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 15, color: '#111', boxSizing: 'border-box', fontFamily: MONO, background: '#fff' }}
            />
            {err && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600, marginTop: 8 }}>{err}</div>}
            <button
              onClick={submit}
              disabled={busy}
              style={{ width: '100%', marginTop: 12, padding: '13px 20px', borderRadius: 10, border: 'none', background: '#111', color: '#fff', fontSize: 14.5, fontWeight: 800, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1, fontFamily: MONO }}
            >
              {busy ? '처리 중…' : '수신거부 하기'}
            </button>
            <p style={{ fontSize: 11.5, color: '#9ca3af', lineHeight: 1.6, margin: '12px 0 0', wordBreak: 'keep-all' }}>
              입력한 번호는 수신거부 처리에만 사용돼요. 신청 중인 특정 행사의 오픈 알림(1회성)은 유지됩니다 — 그것도 원치 않으면 <Link href="/contact" style={{ color: TEAL_DK }}>협회에 알려주세요</Link>.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
