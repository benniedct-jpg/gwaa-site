'use client';

import { useState } from 'react';

const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";

// 커밍순 행사 "오픈 알림 받기" — 예약·프로그램 오픈 시 문자 안내 (event_alerts)
export default function OpenAlert({ eventId, eventTitle }: { eventId: number; eventTitle: string }) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(false);
  const [subAll, setSubAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    const digits = phone.replace(/\D/g, '');
    if (!/^01\d{8,9}$/.test(digits)) { setErr('휴대폰 번호를 확인해 주세요. (예: 010-1234-5678)'); return; }
    if (!agree) { setErr('안내 문자 수신 동의에 체크해 주세요.'); return; }
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, phone: digits, name: name.trim(), subscribeAll: subAll }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error || '신청에 실패했어요. 잠시 후 다시 시도해 주세요.');
      } else {
        setDone(true);
      }
    } catch {
      setErr('신청에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }
    setBusy(false);
  };

  if (done) {
    return (
      <div style={{ fontFamily: MONO, background: '#EDFAF8', border: '1.5px solid #BFF3EC', borderRadius: 16, padding: '22px 24px' }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: '#0A5F59', wordBreak: 'keep-all' }}>🔔 알림 신청 완료!</div>
        <p style={{ fontSize: 13.5, color: '#0D7E76', lineHeight: 1.7, margin: '6px 0 0', wordBreak: 'keep-all' }}>
          이 행사 신청이 열리면 문자로 알려 드릴게요 🐾
        </p>
      </div>
    );
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '12px 14px', border: '1.5px solid #e5e7eb', borderRadius: 10,
    fontSize: 15, color: '#111', boxSizing: 'border-box', fontFamily: MONO, background: '#fff',
  };

  return (
    <div style={{ fontFamily: MONO, background: '#f8fafb', border: '1.5px solid #e5e7eb', borderRadius: 16, padding: '22px 24px' }}>
      <div style={{ fontSize: 15.5, fontWeight: 800, color: '#111', wordBreak: 'keep-all' }}>🔔 오픈 알림 받기</div>
      <p style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.7, margin: '6px 0 14px', wordBreak: 'keep-all' }}>
        이 행사 신청이 열리면 문자로 알려 드려요. 다른 행사 소식은 카카오톡 채널에서 받아 보세요.
      </p>
      <div style={{ display: 'grid', gap: 8 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름 (선택)" maxLength={30} style={inp} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="휴대폰 번호 (필수)" inputMode="numeric" style={inp} />
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#6b7280', lineHeight: 1.6, cursor: 'pointer', wordBreak: 'keep-all' }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 3, accentColor: '#12A79D' }} />
          <span>[필수] 「{eventTitle}」 오픈 안내 문자 발송 목적의 수집·이용에 동의합니다. 목적 외 사용하지 않고 행사 종료 후 파기합니다.</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#6b7280', lineHeight: 1.6, cursor: 'pointer', wordBreak: 'keep-all' }}>
          <input type="checkbox" checked={subAll} onChange={(e) => setSubAll(e.target.checked)} style={{ marginTop: 3, accentColor: '#12A79D' }} />
          <span>[선택] 강원도반려동물협회의 다른 행사 모집·소식(광고성 정보)도 문자로 받는 데 동의해요. 이 행사 오픈 안내와는 별개이고, gwaa.or.kr/unsubscribe 에서 언제든 철회할 수 있어요.</span>
        </label>
        {err && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{err}</div>}
        <button
          onClick={submit}
          disabled={busy}
          style={{ padding: '13px 20px', borderRadius: 10, border: 'none', background: '#12A79D', color: '#fff', fontSize: 14.5, fontWeight: 800, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1, fontFamily: MONO }}
        >
          {busy ? '신청 중…' : '알림 신청하기'}
        </button>
      </div>
    </div>
  );
}
