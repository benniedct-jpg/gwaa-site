'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import ActionLink from '@/components/ui/ActionLink';
import { useFriend } from '@/lib/friends/store';
import { TYPES } from '@/lib/play/travelTypes';
import { COURSES } from '@/lib/travelCourses';
import { NIGHT_VETS } from '@/lib/nightVets';

const ERRORS: Record<string, string> = {
  notfound: '아직 가입한 기록이 없어요. 아래에서 동의하고 시작해 주세요.',
  nophone: '전화번호 제공에 동의해야 가입할 수 있어요. 다시 시도해 주세요.',
  kakao: '카카오 로그인을 마치지 못했어요. 다시 시도해 주세요.',
  config: '카카오 가입을 준비하고 있어요. 잠시 후 다시 시도해 주세요.',
};

type Agree = { terms: boolean; privacy: boolean; age14: boolean; marketing: boolean };

export default function FriendsJoin({ from, error }: { from: string; error: string }) {
  const { status, saves } = useFriend();
  const [agree, setAgree] = useState<Agree>({ terms: false, privacy: false, age14: false, marketing: false });
  const [err, setErr] = useState(ERRORS[error] ?? '');
  const [busy, setBusy] = useState(false);
  const ready = agree.terms && agree.privacy && agree.age14;

  const start = async (mode: 'join' | 'login') => {
    setErr('');
    setBusy(true);
    try {
      const r = await fetch('/api/friends/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, ...agree, source: from, saves }),
      });
      const d = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (r.ok && d.url) { window.location.href = d.url; return; }
      setErr(d.error ?? ERRORS.kakao);
    } catch {
      setErr('인터넷 연결을 확인하고 다시 시도해 주세요.');
    }
    setBusy(false);
  };

  const kept = [
    saves.travel_type && TYPES[saves.travel_type].name,
    ...saves.saved_courses.map((id) => COURSES.find((c) => c.id === id)?.title),
    saves.saved_vet && NIGHT_VETS.find((h) => h.id === saves.saved_vet)?.name,
  ].filter(Boolean);

  if (status === 'friend') {
    return (
      <Shell title="이미 가입했어요">
        <p className="mb-6 text-body leading-relaxed text-ink-soft">저장한 여행 유형과 코스는 내 기록에 모여 있어요.</p>
        <ActionLink href="/friends" className="w-full">내 기록 보기</ActionLink>
      </Shell>
    );
  }

  const check = (key: keyof Agree, label: React.ReactNode) => (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 text-body text-ink">
      <input type="checkbox" checked={agree[key]} onChange={(e) => setAgree({ ...agree, [key]: e.target.checked })} className="size-5 shrink-0 accent-teal-hover" />
      <span>{label}</span>
    </label>
  );
  const doc = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold text-teal-deep underline underline-offset-4">{label}</a>
  );

  return (
    <Shell title="무료로 저장하고 시작해요">
      {kept.length > 0 ? (
        <div className="mb-5 rounded-lg bg-teal-tint p-4">
          <p className="text-sm font-bold text-teal-deep">가입하면 함께 저장돼요</p>
          <p className="mt-1 text-body text-ink">{kept.join(', ')}</p>
        </div>
      ) : (
        <p className="mb-5 text-body leading-relaxed text-ink-soft">여행 유형과 가고 싶은 코스, 우리 동네 병원을 한곳에 모아 둘 수 있어요.</p>
      )}

      <button type="button" onClick={() => setAgree({ ...agree, terms: true, privacy: true, age14: true })} className="mb-2 min-h-12 w-full rounded-full border border-line bg-white px-6 text-body font-bold text-ink hover:border-teal hover:text-teal-deep">
        필수 항목 모두 동의
      </button>
      {check('terms', <>(필수) {doc('/terms', '이용약관')}에 동의해요</>)}
      {check('privacy', <>(필수) {doc('/privacy', '개인정보 수집·이용')}에 동의해요</>)}
      <p className="mb-1 pl-8 text-sm leading-relaxed text-muted">카카오에서 전화번호와 이름을 받아 회원 확인과 기록 저장에 써요. 탈퇴하면 바로 지워요. 동의하지 않아도 되지만 가입은 할 수 없어요.</p>
      {check('age14', '(필수) 만 14세 이상이에요')}
      <div className="my-2 h-px bg-line" />
      {check('marketing', '(선택) 행사·혜택 소식을 카카오톡과 문자로 받을래요')}

      {err && <p role="alert" className="mt-3 text-sm leading-relaxed text-orange-hover">{err}</p>}
      <button type="button" onClick={() => start('join')} disabled={!ready || busy} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-kakao px-6 text-body font-bold text-ink hover:brightness-95 disabled:cursor-default disabled:bg-line disabled:text-muted">
        <MessageCircle className="size-5" aria-hidden />
        {busy ? '카카오로 이동하고 있어요' : '카카오로 무료 가입하기'}
      </button>
      <button type="button" onClick={() => start('login')} disabled={busy} className="mt-2 min-h-11 w-full text-sm text-ink-soft underline underline-offset-4">
        이미 가입했어요. 카카오로 로그인
      </button>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        만 14세 미만은 보호자 계정으로 이용해 주세요. 제휴처 할인은 유료 회원인 <Link href="/mateship" className="underline underline-offset-4">메이트쉽</Link>에서 받을 수 있어요.
      </p>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-surface px-5 py-10 md:py-16">
      <div className="mx-auto w-full max-w-md rounded-xl border border-line bg-white p-6 md:p-8">
        <h1 className="mb-4 font-heading text-h3 font-extrabold tracking-[-0.03em] text-balance text-ink">{title}</h1>
        {children}
      </div>
    </section>
  );
}
