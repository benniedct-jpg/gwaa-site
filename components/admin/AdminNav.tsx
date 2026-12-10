'use client';

import { useState } from 'react';

// 관리자 내비게이션 — 업무 기준 5그룹(2026-12-09 코덱스 회의: 작업기록/codex-관리자개편-회의.md)
// 데스크톱: 왼쪽 사이드바 + 상단 얇은 바(현재 위치·사이트 보기·로그아웃)
// 모바일: 상단 바 + 하단 탭 5개(오늘·행사·접수·회원·더보기)

export type NavItem = { key: string; label: string };
export type NavGroup = { key: string; label: string; icon: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  { key: 'today', label: '오늘', icon: '◎', items: [{ key: 'dashboard', label: '오늘 할 일' }] },
  { key: 'event', label: '행사 운영', icon: '▦', items: [
    { key: 'events', label: '행사 관리' }, { key: 'bookings', label: '예약·입금' },
    { key: 'sellers', label: '셀러' }, { key: 'survey', label: '만족도' }, { key: 'notify', label: '안내 발송' }, { key: 'archive', label: '지난 행사' },
  ] },
  { key: 'inbox', label: '접수함', icon: '✉', items: [
    { key: 'inquiries', label: '문의' }, { key: 'applications', label: '교육·메이트쉽 신청' }, { key: 'proposals', label: '제안·확인 필요' }, { key: 'sms', label: '문자·이메일 보내기' },
  ] },
  { key: 'member', label: '회원·결제', icon: '◉', items: [{ key: 'members', label: '회원' }, { key: 'payments', label: '회비 결제' }] },
  { key: 'site', label: '사이트 관리', icon: '⚙', items: [
    { key: 'content', label: '콘텐츠' }, { key: 'images', label: '이미지' }, { key: 'travel', label: '여행지' }, { key: 'partners', label: '제휴업체' }, { key: 'settings', label: '설정' },
  ] },
];

const groupOf = (tab: string) => NAV.find((g) => g.items.some((i) => i.key === tab)) ?? NAV[0];
const labelOf = (tab: string) => NAV.flatMap((g) => g.items).find((i) => i.key === tab)?.label ?? '';

// 모바일 하단 탭 — 그룹의 대표 화면으로 이동
const MOBILE: { group: string; label: string; icon: string; tab: string }[] = [
  { group: 'today', label: '오늘', icon: '◎', tab: 'dashboard' },
  { group: 'event', label: '행사', icon: '▦', tab: 'bookings' },
  { group: 'inbox', label: '접수', icon: '✉', tab: 'inquiries' },
  { group: 'member', label: '회원', icon: '◉', tab: 'members' },
];

const C = { teal: '#0D7E76', tealBg: '#EDFAF8', line: '#e8ecef', ink: '#111827', sub: '#6b7280', red: '#dc2626' };

export default function AdminNav({ tab, onTab, onLogout, badges = {} }: { tab: string; onTab: (t: string) => void; onLogout: () => void; badges?: Record<string, number> }) {
  const [more, setMore] = useState(false);
  const group = groupOf(tab);
  const go = (t: string) => { setMore(false); onTab(t); };
  const groupBadge = (g: NavGroup) => g.items.reduce((n, i) => n + (badges[i.key] || 0), 0);

  return (
    <>
      <style>{`
        .an-side{position:fixed;inset:0 auto 0 0;width:232px;background:#fff;border-right:1px solid ${C.line};display:flex;flex-direction:column;z-index:110}
        .an-top{position:sticky;top:0;z-index:100;height:56px;background:rgba(255,255,255,.92);backdrop-filter:saturate(1.4) blur(8px);border-bottom:1px solid ${C.line};display:flex;align-items:center;justify-content:space-between;padding:0 28px;margin-left:232px}
        .an-side nav{scrollbar-width:thin;scrollbar-color:#e5e7eb transparent}.an-side nav::-webkit-scrollbar{width:6px}.an-side nav::-webkit-scrollbar-thumb{background:#e5e7eb;border-radius:3px}
        .an-bottom,.an-mtitle{display:none}
        .adm-cards{display:none}
        .an-item{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;border:none;background:none;font:inherit;font-size:14px;color:#374151;padding:7px 12px 7px 34px;border-radius:8px;cursor:pointer}
        .an-item:hover{background:#f5f7f8}
        .an-item[data-on="1"]{background:${C.tealBg};color:${C.teal};font-weight:700}
        .an-badge{min-width:18px;height:18px;border-radius:9px;background:${C.red};color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;padding:0 5px}
        @media (max-width: 899px){
          .an-side{display:none}
          .an-top{margin-left:0;padding:0 16px;height:52px}
          .an-crumb{display:none}
          .an-mtitle{display:block}
          .adm-tbl{display:none}
          .adm-cards{display:block}
          .an-bottom{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:120;background:#fff;border-top:1px solid ${C.line};padding-bottom:env(safe-area-inset-bottom)}
        }
      `}</style>

      {/* 데스크톱 사이드바 */}
      <aside className="an-side" aria-label="관리자 메뉴">
        <div style={{ height: 56, display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', borderBottom: `1px solid ${C.line}` }}>
          <span style={{ width: 28, height: 28, borderRadius: 8, background: C.teal, color: '#fff', fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>G</span>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.ink }}>협회 관리자</div>
            <div style={{ fontSize: 11, color: C.sub }}>강원도반려동물협회</div>
          </div>
        </div>
        <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 10px' }}>
          {NAV.map((g) => (
            <div key={g.key} style={{ marginBottom: 10 }}>
              {g.items.length === 1 ? (
                <button className="an-item" data-on={tab === g.items[0].key ? '1' : '0'} onClick={() => go(g.items[0].key)} style={{ paddingLeft: 12, fontWeight: 700 }}>
                  <span><span style={{ display: 'inline-block', width: 22, color: C.sub }}>{g.icon}</span>{g.label}</span>
                  {groupBadge(g) > 0 && <span className="an-badge">{groupBadge(g)}</span>}
                </button>
              ) : (
                <>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.sub, padding: '8px 12px 4px' }}><span style={{ display: 'inline-block', width: 22 }}>{g.icon}</span>{g.label}</div>
                  {g.items.map((i) => (
                    <button key={i.key} className="an-item" data-on={tab === i.key ? '1' : '0'} onClick={() => go(i.key)}>
                      <span>{i.label}</span>{(badges[i.key] || 0) > 0 && <span className="an-badge">{badges[i.key]}</span>}
                    </button>
                  ))}
                </>
              )}
            </div>
          ))}
        </nav>
      </aside>

      {/* 상단 바 */}
      <header className="an-top">
        <div className="an-crumb" style={{ fontSize: 13, color: C.sub }}>
          {group.items.length > 1 && <>{group.label}<span style={{ margin: '0 8px', color: '#d1d5db' }}>/</span></>}
          <b style={{ color: C.ink }}>{labelOf(tab)}</b>
        </div>
        <div className="an-mtitle" style={{ fontSize: 15, fontWeight: 800, color: C.ink }}>{labelOf(tab)}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <a href="/staff/checkin" target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: C.sub, textDecoration: 'none', padding: '6px 10px', borderRadius: 8 }}>현장 입장 ↗</a>
          <a href="/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: C.sub, textDecoration: 'none', padding: '6px 10px', borderRadius: 8 }}>사이트 보기 ↗</a>
          <button onClick={onLogout} style={{ fontSize: 13, color: C.sub, background: 'none', border: `1px solid ${C.line}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>로그아웃</button>
        </div>
      </header>

      {/* 모바일 하단 탭 */}
      <nav className="an-bottom" aria-label="관리자 하단 메뉴">
        {[...MOBILE, { group: 'more', label: '더보기', icon: '☰', tab: '' }].map((m) => {
          const on = m.group === 'more' ? more : !more && group.key === m.group;
          const g = NAV.find((x) => x.key === m.group);
          const b = g ? groupBadge(g) : 0;
          return (
            <button key={m.group} onClick={() => (m.group === 'more' ? setMore((v) => !v) : go(m.tab))}
              style={{ flex: 1, border: 'none', background: 'none', padding: '8px 0 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, color: on ? C.teal : '#9ca3af', fontFamily: 'inherit', cursor: 'pointer', position: 'relative' }}>
              <span style={{ fontSize: 18, lineHeight: 1 }}>{m.icon}</span>
              <span style={{ fontSize: 11, fontWeight: on ? 800 : 600 }}>{m.label}</span>
              {b > 0 && <span className="an-badge" style={{ position: 'absolute', top: 4, left: '56%' }}>{b}</span>}
            </button>
          );
        })}
      </nav>

      {/* 모바일 더보기 시트 */}
      {more && (
        <div onClick={() => setMore(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(17,24,39,.35)', zIndex: 115 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '78vh', overflowY: 'auto', background: '#fff', borderRadius: '16px 16px 0 0', padding: '16px 16px 88px' }}>
            {NAV.filter((g) => g.key !== 'today').map((g) => (
              <div key={g.key} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.sub, margin: '4px 4px 6px' }}>{g.label}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {g.items.map((i) => (
                    <button key={i.key} onClick={() => go(i.key)} style={{ textAlign: 'left', border: `1px solid ${tab === i.key ? C.teal : C.line}`, background: tab === i.key ? C.tealBg : '#fff', color: tab === i.key ? C.teal : C.ink, borderRadius: 10, padding: '11px 12px', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {i.label}{(badges[i.key] || 0) > 0 && <span className="an-badge">{badges[i.key]}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
