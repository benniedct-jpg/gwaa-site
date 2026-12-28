'use client';

import { useState, type KeyboardEvent } from 'react';
import { Store, Building2, Check } from 'lucide-react';
import ProposalModal from '@/components/shared/ProposalModal';

type Tab = 'member' | 'sponsor';

const CONTENT: Record<Tab, {
  label: string;
  icon: typeof Store;
  title: string;
  lead: string;
  who: string[];
  get: string[];
  steps: string[];
  cta: string;
}> = {
  member: {
    label: '회원사 신청',
    icon: Store,
    title: '반려동물을 반기는 가게라면 회원사로 함께해요',
    lead: '메이트쉽 회원에게 회원가를 제공하면 협회가 가게를 소개해요.',
    who: ['반려동물 동반 숙박·카페·식당·캠핑장', '사료·간식·용품·펫케어 브랜드', '동물병원·미용·교육 등 반려 서비스'],
    get: ['홈과 메이트쉽 페이지 제휴처 목록에 소개', '가게 전용 상세 페이지', '회원증(QR)으로 회원인지 바로 확인'],
    steps: ['아래 신청서를 남겨 주세요', '담당자가 연락드려 혜택 조건을 함께 정해요', '제휴처로 등록되면 회원에게 안내해요'],
    cta: '회원사 신청서 쓰기',
  },
  sponsor: {
    label: '기업 협찬',
    icon: Building2,
    title: '반려 행사를 함께 만들 기업을 찾아요',
    lead: '2021년부터 누적 참가자 4만 명 이상이 함께한 협회 행사에서 반려인을 직접 만날 수 있어요.',
    who: ['펫푸드·용품·펫테크 브랜드', '반려동물 동반 여행·숙박·레저 기업', '지역과 함께하려는 기업·기관'],
    get: ['행사 현장 부스와 체험 프로그램 운영', '협찬 물품 전달과 브랜드 소개', '행사별로 맞춘 협찬 방식 제안'],
    steps: ['아래 문의서를 남겨 주세요', '담당자가 다가오는 행사 일정과 방식을 안내해요', '조건이 맞으면 협찬 내용을 확정해요'],
    cta: '협찬 문의하기',
  },
};

export default function PartnersTabs({ initialTab }: { initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [open, setOpen] = useState(false);

  const TABS = Object.keys(CONTENT) as Tab[];
  // 좌우 화살표·Home·End로 탭 이동(WAI-ARIA 탭 패턴)
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.indexOf(tab);
    const next =
      e.key === 'ArrowRight' ? TABS[(i + 1) % TABS.length]
      : e.key === 'ArrowLeft' ? TABS[(i - 1 + TABS.length) % TABS.length]
      : e.key === 'Home' ? TABS[0]
      : e.key === 'End' ? TABS[TABS.length - 1]
      : null;
    if (!next) return;
    e.preventDefault();
    selectTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const selectTab = (t: Tab) => {
    setTab(t);
    // 주소에 탭을 남겨 공유·새로고침 시 같은 탭이 열리게 (페이지 이동 없이)
    window.history.replaceState(null, '', t === 'sponsor' ? '/partners?tab=sponsor' : '/partners');
  };

  return (
    <div className="bg-white">
      <section className="bg-teal-tint px-5 pt-14 pb-10 md:px-10 md:pt-20 lg:px-15">
        <div className="mx-auto max-w-(--content-max)">
          <p className="mb-2 text-sm font-bold text-teal-deep">함께하기</p>
          <h1 className="font-heading text-section leading-tight font-black tracking-[-0.03em] text-balance text-ink">
            강원의 반려 문화를 같이 만들어요
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-pretty text-ink-soft">
            지역 가게는 회원사로, 기업은 협찬으로 함께할 수 있어요. 맞는 쪽을 골라 신청해 주세요.
          </p>

          <div role="tablist" aria-label="함께하는 방법" className="mt-8 inline-flex rounded-full bg-white p-1 shadow-sm">
            {TABS.map((t) => {
              const Icon = CONTENT[t].icon;
              const active = tab === t;
              return (
                <button
                  key={t}
                  id={`tab-${t}`}
                  role="tab"
                  aria-selected={active}
                  aria-controls={`partners-panel-${t}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectTab(t)}
                  onKeyDown={onTabKey}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-body font-bold transition-colors duration-200 ${active ? 'bg-teal-hover text-white' : 'text-ink-soft hover:text-ink'}`}
                >
                  <Icon className="size-4" aria-hidden />
                  {CONTENT[t].label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 두 탭의 내용을 모두 HTML에 둔다(가려진 탭은 hidden) — 기업 협찬 안내도 /partners 첫 HTML에서 읽힌다 */}
      {TABS.map((t) => {
        const c = CONTENT[t];
        return (
      <section key={t} id={`partners-panel-${t}`} role="tabpanel" aria-labelledby={`tab-${t}`} tabIndex={0} hidden={tab !== t} className="px-5 py-14 md:px-10 md:py-20 lg:px-15">
        <div className="mx-auto max-w-(--content-max)">
          <h2 className="font-heading text-[clamp(22px,2.6vw,32px)] leading-snug font-extrabold tracking-[-0.03em] text-balance text-ink">{c.title}</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-pretty text-ink-soft">{c.lead}</p>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { h: '이런 곳과 함께해요', list: c.who },
              { h: '함께하면', list: c.get },
              { h: '진행 순서', list: c.steps, numbered: true },
            ].map((col) => (
              <div key={col.h} className="rounded-xl border border-line p-6">
                <h3 className="mb-4 text-base font-extrabold text-ink">{col.h}</h3>
                <ul className="flex flex-col gap-3">
                  {col.list.map((item, i) => (
                    <li key={item} className="flex items-start gap-2.5 text-body leading-relaxed text-ink-soft">
                      {col.numbered ? (
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-teal-tint text-xs font-bold text-teal-deep">{i + 1}</span>
                      ) : (
                        <Check className="mt-1 size-4 shrink-0 text-teal-deep" aria-hidden />
                      )}
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              onClick={() => setOpen(true)}
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-teal-hover px-7 text-body font-bold text-white transition-colors duration-200 hover:bg-teal-deep"
            >
              {c.cta}
            </button>
            <p className="text-sm text-muted">전화 문의 033-813-0333</p>
          </div>
        </div>
      </section>
        );
      })}

      <ProposalModal kind={tab === 'sponsor' ? 'sponsor' : 'mateship'} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
