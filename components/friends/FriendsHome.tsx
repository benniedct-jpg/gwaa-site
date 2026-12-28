'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ActionLink from '@/components/ui/ActionLink';
import { FRIEND_REGIONS, FRIENDS_NAME, withParticle, type Friend, type Saves } from '@/lib/friends/shared';
import { clearGuest, loadFriend, updateFriend, useFriend } from '@/lib/friends/store';
import { NIGHT_VETS } from '@/lib/nightVets';
import { TYPES } from '@/lib/play/travelTypes';
import { COURSES } from '@/lib/travelCourses';

const card = 'rounded-xl border border-line bg-white p-5 md:p-6';
const h2 = 'font-heading text-card font-extrabold tracking-[-0.02em] text-ink';
const field = 'mt-1.5 block min-h-12 w-full rounded-md border border-line bg-white px-4 text-base text-ink focus-visible:outline-2 focus-visible:outline-teal';
const solid = 'min-h-12 w-full rounded-full bg-teal-hover px-6 text-body font-bold text-white transition-colors duration-200 hover:bg-teal-deep disabled:opacity-60';

export default function FriendsHome({ welcome, justLoggedIn }: { welcome: boolean; justLoggedIn: boolean }) {
  const { status, friend, saves } = useFriend();
  const router = useRouter();

  // 카카오에서 막 돌아왔으면 서버 기록으로 바꾸고, 새로고침에 남지 않게 주소를 정리한다
  useEffect(() => {
    if (!justLoggedIn) return;
    clearGuest();
    void loadFriend(true);
    window.history.replaceState(null, '', '/friends');
  }, [justLoggedIn]);

  if (status === 'loading') return <Frame title="내 기록"><p className="text-body text-muted">불러오는 중이에요</p></Frame>;
  if (status === 'error') {
    return (
      <Frame title="기록을 불러오지 못했어요">
        <button type="button" onClick={() => loadFriend(true)} className={solid}>다시 불러오기</button>
      </Frame>
    );
  }
  if (!friend) {
    const any = saves.travel_type || saves.saved_courses.length || saves.saved_vet;
    return (
      <Frame title={any ? '이 휴대폰에만 저장돼 있어요' : '아직 저장한 기록이 없어요'}>
        <p className="mb-6 text-body leading-relaxed text-ink-soft">{any ? '무료로 가입하면 휴대폰을 바꿔도 기록이 남아요.' : '1분이면 끝나는 여행 유형 테스트부터 해 보세요.'}</p>
        <div className="grid gap-3">
          {!any && <ActionLink href="/play">여행 유형 알아보기</ActionLink>}
          <ActionLink href="/friends/join" variant={any ? 'primary' : 'secondary'}>카카오로 무료 가입하기</ActionLink>
        </div>
      </Frame>
    );
  }

  const pet = friend.pet_name || '우리 아이';
  return (
    <Frame title={`${withParticle(pet, '이랑', '랑')} 강원에서`} wide>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <TravelerCard pet={pet} saves={saves} />
        {welcome && !friend.pet_name
          ? <PetForm friend={friend} title="저장했어요. 우리 아이 이름을 알려 주세요" />
          : <VetCard saves={saves} />}
        <CourseCard saves={saves} />
        {saves.saved_courses.includes('gangneung') && (
          <section className={card}>
            <h2 className={h2}>강릉 코스를 저장하셨네요</h2>
            <p className="mt-2 mb-4 text-body leading-relaxed text-ink-soft">코스에 있는 세인트존스호텔은 메이트쉽 회원이면 특별회원가로 이용할 수 있어요.</p>
            <ActionLink href="/mateship" variant="secondary" className="w-full">메이트쉽 알아보기</ActionLink>
          </section>
        )}
        {welcome && !friend.pet_name ? <VetCard saves={saves} /> : <PetForm key={friend.pet_name} friend={friend} title="우리 아이 정보" />}
        <Account friend={friend} onLeave={() => { void loadFriend(true); router.push('/'); }} />
      </div>
    </Frame>
  );
}

function Frame({ title, wide, children }: { title: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <section className="bg-surface px-5 py-10 md:py-16">
      <div className={`mx-auto w-full ${wide ? 'max-w-4xl' : 'max-w-md'}`}>
        <h1 className="mb-6 font-heading text-section font-extrabold tracking-[-0.03em] text-balance text-ink">{title}</h1>
        {children}
      </div>
    </section>
  );
}

function TravelerCard({ pet, saves }: { pet: string; saves: Saves }) {
  const type = saves.travel_type ? TYPES[saves.travel_type] : null;
  return (
    <section className="rounded-xl border-2 border-orange bg-white p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <Image src="/gwaa-logo.png" alt="GWAA 강원도반려동물협회" width={110} height={48} className="h-8 w-auto" />
        <span className="text-sm font-bold text-orange-hover">{FRIENDS_NAME}</span>
      </div>
      <Image src="/images/brand/mascot-dog.png" alt="" width={760} height={584} className="mx-auto my-4 h-auto w-44" />
      <h2 className="font-heading text-h3 leading-tight font-extrabold tracking-[-0.03em] text-balance text-ink">
        {type ? `${withParticle(pet, '은', '는')} ${type.name}` : `${withParticle(pet, '이랑', '랑')} 강원 여행`}
      </h2>
      <p className="mt-1.5 text-body text-ink-soft">{type ? type.tagline : '여행 유형을 알아보면 카드에 함께 적혀요.'}</p>
      <p className="mt-3 border-t border-line pt-3 text-sm text-muted">무료 회원 카드 · 제휴 할인 미포함</p>
      <ActionLink href={type ? `/play?r=${type.code}` : '/play'} variant={type ? 'secondary' : 'primary'} className="mt-4 w-full">
        {type ? '여행 유형 자세히 보기' : '여행 유형 알아보기'}
      </ActionLink>
    </section>
  );
}

function CourseCard({ saves }: { saves: Saves }) {
  const [err, setErr] = useState('');
  const items = COURSES.filter((c) => saves.saved_courses.includes(c.id));
  const remove = async (id: string) => setErr((await updateFriend({ saved_courses: saves.saved_courses.filter((c) => c !== id) })) ?? '');
  return (
    <section className={card}>
      <h2 className={h2}>가고 싶은 코스 {items.length}개</h2>
      {items.length ? (
        <ul className="mt-2 divide-y divide-line">
          {items.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1"><p className="text-body font-bold text-ink">{c.title}</p><p className="text-sm text-muted">{c.subtitle}</p></div>
              <button type="button" onClick={() => remove(c.id)} aria-label={`${c.title} 저장 취소`} className="min-h-11 shrink-0 px-2 text-sm text-ink-soft underline underline-offset-4">빼기</button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-body leading-relaxed text-ink-soft">마음에 드는 코스를 저장하면 여기에 모여요.</p>}
      {err && <p role="alert" className="mt-2 text-sm text-orange-hover">{err}</p>}
      <ActionLink href="/travel" variant="secondary" className="mt-3 w-full">코스 둘러보기</ActionLink>
    </section>
  );
}

function VetCard({ saves }: { saves: Saves }) {
  const [err, setErr] = useState('');
  const vet = NIGHT_VETS.find((h) => h.id === saves.saved_vet);
  return (
    <section className={card}>
      <h2 className={h2}>급할 때 갈 병원</h2>
      <label className="mt-3 block text-sm font-bold text-ink-soft">
        우리 동네
        <select value={saves.saved_vet ?? ''} onChange={async (e) => setErr((await updateFriend({ saved_vet: e.target.value || null })) ?? '')} className={field}>
          <option value="">지역을 골라 주세요</option>
          {NIGHT_VETS.map((h) => <option key={h.id} value={h.id}>{h.region}</option>)}
        </select>
      </label>
      {vet && (
        <div className="mt-4">
          <p className="text-body font-bold text-ink">{vet.name}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{vet.hours}</p>
          {vet.note && <p className="mt-1 text-sm leading-relaxed text-orange-hover">{vet.note}</p>}
          <a href={`tel:${vet.phone}`} className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-teal-hover px-6 text-body font-bold text-white hover:bg-teal-deep">{vet.phone} 전화하기</a>
          <p className="mt-2 text-sm text-muted">출발 전에 꼭 전화로 확인하세요.</p>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-orange-hover">{err}</p>}
      <ActionLink href="/emergency" variant="text" className="mt-1">응급 가이드 전체 보기</ActionLink>
    </section>
  );
}

function PetForm({ friend, title }: { friend: Friend; title: string }) {
  const [v, setV] = useState({ pet_name: friend.pet_name ?? '', pet_breed: friend.pet_breed ?? '', pet_birth: friend.pet_birth ?? '', region: friend.region ?? '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const on = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setV({ ...v, [k]: e.target.value }); setMsg(''); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg((await updateFriend(v)) ?? '저장했어요.');
    setBusy(false);
  };
  const label = 'mt-3 block text-sm font-bold text-ink-soft';
  return (
    <form onSubmit={save} className={card}>
      <h2 className={h2}>{title}</h2>
      <p className="mt-1 text-sm text-muted">모두 선택이에요. 나중에 적어도 돼요.</p>
      <label className={label}>이름<input value={v.pet_name} onChange={on('pet_name')} maxLength={12} autoComplete="off" placeholder="예: 봄이" className={field} /></label>
      <label className={label}>견종<input value={v.pet_breed} onChange={on('pet_breed')} maxLength={30} autoComplete="off" placeholder="예: 믹스" className={field} /></label>
      <label className={label}>생일<input type="date" value={v.pet_birth} onChange={on('pet_birth')} className={field} /></label>
      <label className={label}>사는 지역
        <select value={v.region} onChange={on('region')} className={field}>
          <option value="">고르지 않음</option>
          {FRIEND_REGIONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <button type="submit" disabled={busy} className={`mt-4 ${solid}`}>저장</button>
      <p role="status" className="mt-2 text-sm text-ink-soft">{msg}</p>
    </form>
  );
}

function Account({ friend, onLeave }: { friend: Friend; onLeave: () => void }) {
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState('');
  const call = async (path: string, method: string) => {
    setErr('');
    const r = await fetch(path, { method }).catch(() => null);
    if (r?.ok) onLeave();
    else setErr('처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
  };
  return (
    <section className={card}>
      <h2 className={h2}>내 정보</h2>
      <label className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 text-body text-ink">
        <input type="checkbox" checked={friend.marketing_opt_in} onChange={async (e) => setErr((await updateFriend({ marketing_opt_in: e.target.checked })) ?? '')} className="size-5 shrink-0 accent-teal-hover" />
        행사·혜택 소식을 카카오톡과 문자로 받을래요
      </label>
      {err && <p role="alert" className="mt-1 text-sm text-orange-hover">{err}</p>}
      {ask ? (
        <div className="mt-3 rounded-lg bg-orange-tint p-4">
          <p className="text-body leading-relaxed text-ink">탈퇴하면 저장한 기록이 바로 지워지고 되돌릴 수 없어요.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => call('/api/friends/me', 'DELETE')} className="min-h-11 rounded-full bg-orange-hover px-4 text-sm font-bold text-white">탈퇴하기</button>
            <button type="button" onClick={() => setAsk(false)} className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink">그만두기</button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex gap-4 text-sm text-ink-soft">
          <button type="button" onClick={() => call('/api/friends/logout', 'POST')} className="min-h-11 underline underline-offset-4">로그아웃</button>
          <button type="button" onClick={() => setAsk(true)} className="min-h-11 underline underline-offset-4">회원 탈퇴</button>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">개인정보 처리방침</Link>
        </div>
      )}
    </section>
  );
}
