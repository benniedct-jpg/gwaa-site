'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Ev = { id: number; title: string; start_date?: string | null; end_date?: string | null };
type Bk = { id: number; name: string; last4: string; headcount: number; type: string; label: string; zone: string; site: string; checked_in_at: string | null };

const TEAL = '#12A79D'; const TEAL_DK = '#0A5F59';
const time = (v: string) => new Date(v).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
const seatOf = (b: Bk) => (b.site ? `${b.zone ? `${b.zone}-` : ''}${b.site}` : b.label || '관람권');

export default function CheckinClient() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [events, setEvents] = useState<Ev[]>([]);
  const [ev, setEv] = useState<Ev | null>(null);
  const [list, setList] = useState<Bk[]>([]);
  const [q, setQ] = useState('');
  const [view, setView] = useState<'todo' | 'done' | 'all'>('todo');
  const [busy, setBusy] = useState<number | null>(null);
  const [flash, setFlash] = useState<{ text: string; bad?: boolean } | null>(null);
  const evRef = useRef<number | null>(null);

  const load = useCallback(async (eventId?: number | null) => {
    const id = eventId ?? evRef.current;
    let r: Response;
    try { r = await fetch(`/api/staff/checkin${id ? `?event_id=${id}` : ''}`, { cache: 'no-store' }); }
    catch { setErr('연결이 끊겼어요. 인터넷을 확인하고 다시 불러와 주세요.'); setAuthed((a) => a ?? false); return; }
    if (r.status === 401) { setAuthed(false); return; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || '불러오지 못했어요. 잠시 후 다시 시도해 주세요.'); setAuthed((a) => a ?? false); return; }
    setAuthed(true); setErr(''); setEvents(j.events ?? []); setEv(j.event); evRef.current = j.event?.id ?? null; setList(j.bookings ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);
  // 여러 스태프가 동시에 처리하므로 20초마다 새로 고침
  useEffect(() => { if (!authed) return; const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 20000); return () => clearInterval(t); }, [authed, load]);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 3500); return () => clearTimeout(t); }, [flash]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const r = await fetch('/api/staff/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || '로그인하지 못했어요.'); return; }
    setCode(''); load();
  };

  const act = async (b: Bk, undo = false) => {
    if (busy) return;
    if (undo && !confirm(`${b.name}님(끝 ${b.last4}) 입장 처리를 취소할까요?`)) return;
    setBusy(b.id);
    try {
      let r: Response;
      try { r = await fetch('/api/staff/checkin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, undo }) }); }
      catch { setFlash({ text: '연결이 끊겨 처리하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', bad: true }); return; }
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { setAuthed(false); return; }
      if (!r.ok) { setFlash({ text: j.error || '처리하지 못했어요.', bad: true }); if (j.stale) load(); return; }
      setList((p) => p.map((x) => (x.id === b.id ? { ...x, checked_in_at: undo ? null : (j.checked_in_at ?? x.checked_in_at ?? new Date().toISOString()) } : x)));
      if (!undo && !j.already) setQ('');
      setFlash(undo ? { text: `${b.name}님 입장 취소됨` } : j.already ? { text: `${b.name}님은 이미 입장했어요`, bad: true } : { text: `${b.name}님 ${b.headcount}명 입장 완료 · ${seatOf(b)}` });
      if (j.already) load();
    } finally { setBusy(null); }
  };

  const digits = q.replace(/\D/g, '');
  const shown = useMemo(() => {
    const s = q.trim().replace(/\s/g, '');
    // 검색 중에는 입장 여부와 상관없이 모두 보여준다(방금 처리한 사람이 사라져 헷갈리지 않게)
    return list.filter((b) => (s || view === 'all' || (view === 'done' ? !!b.checked_in_at : !b.checked_in_at)))
      .filter((b) => !s || (digits.length >= 2 && digits === s ? b.last4.includes(digits) || String(b.id) === digits : b.name.replace(/\s/g, '').includes(s)));
  }, [list, q, view, digits]);
  const done = list.filter((b) => b.checked_in_at);
  const people = (a: Bk[]) => a.reduce((n, b) => n + b.headcount, 0);

  const wrap: React.CSSProperties = { minHeight: '100dvh', background: '#f6f8f9', fontFamily: 'Pretendard, -apple-system, sans-serif', color: '#111827', paddingBottom: 40 };
  const tab = (on: boolean): React.CSSProperties => ({ flex: 1, padding: '10px 0', borderRadius: 10, border: 'none', fontSize: 15, fontWeight: 700, fontFamily: 'inherit', background: on ? TEAL_DK : '#fff', color: on ? '#fff' : '#374151', cursor: 'pointer' });

  const bodyFix = <style>{'body{padding-top:0!important;background:#f6f8f9}'}</style>;
  if (authed === null) return <div style={{ ...wrap, display: 'grid', placeItems: 'center' }}>{bodyFix}불러오는 중…</div>;

  if (!authed) return (
    <div style={{ ...wrap, display: 'grid', placeItems: 'center', padding: 20, boxSizing: 'border-box' }}>
      {bodyFix}
      <form onSubmit={login} style={{ width: '100%', maxWidth: 360, background: '#fff', borderRadius: 18, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,.06)' }}>
        <div style={{ fontSize: 13, color: TEAL, fontWeight: 800 }}>강원도반려동물협회</div>
        <h1 style={{ fontSize: 22, margin: '6px 0 4px' }}>현장 입장 확인</h1>
        <p style={{ fontSize: 14, color: '#6b7280', margin: '0 0 18px' }}>운영진에게 받은 스태프 코드를 입력해 주세요.</p>
        <input value={code} onChange={(e) => setCode(e.target.value)} type="password" autoComplete="off" inputMode="text" placeholder="스태프 코드" aria-label="스태프 코드"
          style={{ width: '100%', boxSizing: 'border-box', fontSize: 18, padding: '14px 16px', borderRadius: 12, border: '1px solid #d1d5db', fontFamily: 'inherit' }} />
        {err && <div role="alert" style={{ color: '#b91c1c', fontSize: 14, marginTop: 10 }}>{err}</div>}
        <button type="submit" disabled={!code.trim()} style={{ width: '100%', marginTop: 14, padding: '15px 0', borderRadius: 12, border: 'none', background: TEAL, color: '#fff', fontSize: 17, fontWeight: 800, fontFamily: 'inherit', opacity: code.trim() ? 1 : 0.5 }}>입장 확인 시작</button>
      </form>
    </div>
  );

  return (
    <div style={wrap}>
      {bodyFix}
      <header style={{ position: 'sticky', top: 0, zIndex: 5, background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '12px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, color: TEAL, fontWeight: 800 }}>현장 입장</div>
            <div style={{ fontSize: 16, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ev?.title ?? '입장 받는 행사 없음'}</div>
          </div>
          {ev && <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: TEAL_DK, lineHeight: 1 }}>{people(done)}<span style={{ fontSize: 14, color: '#6b7280', fontWeight: 700 }}> / {people(list)}명</span></div>
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>예약 {done.length} / {list.length}건 입장</div>
          </div>}
        </div>
        {events.length > 1 && (
          <select value={ev?.id ?? ''} onChange={(e) => { setQ(''); load(Number(e.target.value)); }} aria-label="행사 선택"
            style={{ marginTop: 10, width: '100%', fontSize: 16, padding: '9px 10px', borderRadius: 10, border: '1px solid #d1d5db', fontFamily: 'inherit', background: '#fff' }}>
            {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        )}
        {ev && <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름 또는 연락처 끝 4자리" aria-label="이름 또는 연락처 끝 4자리 검색" enterKeyHint="search"
            style={{ marginTop: 10, width: '100%', boxSizing: 'border-box', fontSize: 17, padding: '12px 14px', borderRadius: 12, border: `2px solid ${TEAL}`, fontFamily: 'inherit' }} />
          <div style={{ display: 'flex', gap: 6, marginTop: 10, background: '#f3f4f6', padding: 4, borderRadius: 12 }}>
            <button onClick={() => setView('todo')} style={tab(view === 'todo')}>미입장 {list.length - done.length}</button>
            <button onClick={() => setView('done')} style={tab(view === 'done')}>입장 {done.length}</button>
            <button onClick={() => setView('all')} style={tab(view === 'all')}>전체</button>
          </div>
        </>}
      </header>

      {flash && <div role="status" style={{ position: 'fixed', left: 12, right: 12, bottom: 16, zIndex: 10, padding: '14px 16px', borderRadius: 14, fontSize: 16, fontWeight: 800, color: '#fff', background: flash.bad ? '#b45309' : TEAL_DK, boxShadow: '0 6px 24px rgba(0,0,0,.2)' }}>{flash.text}</div>}

      <main style={{ padding: '12px 12px 0', maxWidth: 640, margin: '0 auto' }}>
        {err && <div role="alert" style={{ color: '#b91c1c', fontSize: 14, margin: '8px 4px' }}>{err}</div>}
        {!ev && <div style={{ background: '#fff', borderRadius: 14, padding: 20, fontSize: 15, color: '#4b5563' }}>입장 가능한 행사가 없어요. 행사 시작 3일 전부터 표시돼요.</div>}
        {ev && shown.length === 0 && <div style={{ textAlign: 'center', color: '#6b7280', padding: '30px 0', fontSize: 15 }}>{q ? '예약을 찾지 못했어요. 이름이나 연락처 끝 4자리를 확인해 주세요.' : view === 'todo' ? '모두 입장했어요.' : '입장 처리된 예약이 없어요.'}</div>}
        {shown.map((b) => (
          <div key={b.id} style={{ background: '#fff', borderRadius: 14, padding: '14px 14px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12, border: b.checked_in_at ? `1px solid #c7ece8` : '1px solid #e5e7eb' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{b.name} <span style={{ fontSize: 14, color: '#6b7280', fontWeight: 600 }}>· 끝 {b.last4 || '—'}</span></div>
              <div style={{ fontSize: 14, color: '#374151', marginTop: 3 }}>{b.headcount}명 · {seatOf(b)} <span style={{ color: '#9ca3af' }}>#{b.id}</span></div>
              {b.checked_in_at && <div style={{ fontSize: 13, color: TEAL_DK, fontWeight: 700, marginTop: 3 }}>✓ {time(b.checked_in_at)} 입장</div>}
            </div>
            {b.checked_in_at
              ? <button onClick={() => act(b, true)} disabled={busy === b.id} style={{ flexShrink: 0, padding: '10px 12px', borderRadius: 10, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', fontSize: 13, fontWeight: 700, fontFamily: 'inherit' }}>입장 취소</button>
              : <button onClick={() => act(b)} disabled={busy === b.id} style={{ flexShrink: 0, minWidth: 92, padding: '15px 14px', borderRadius: 12, border: 'none', background: TEAL, color: '#fff', fontSize: 17, fontWeight: 800, fontFamily: 'inherit', opacity: busy === b.id ? 0.6 : 1 }}>{busy === b.id ? '처리 중' : '입장'}</button>}
          </div>
        ))}
      </main>
    </div>
  );
}
