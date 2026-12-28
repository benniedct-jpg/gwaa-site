'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FRIENDS_ENABLED } from '@/lib/friends/shared';
import { updateFriend, useFriend } from '@/lib/friends/store';

// 여행 유형 결과를 저장하는 버튼 — 테스트를 직접 마친 사람에게만 보여 준다.
export default function SaveTypeCta({ code }: { code: string }) {
  return FRIENDS_ENABLED ? <Cta code={code} /> : null;
}

function Cta({ code }: { code: string }) {
  const { status, saves } = useFriend();
  const router = useRouter();
  const [err, setErr] = useState('');
  const isFriend = status === 'friend';
  const done = isFriend && saves.travel_type === code;

  const save = async () => {
    setErr('');
    if (done) { router.push('/friends'); return; }
    const problem = await updateFriend({ travel_type: code });
    if (problem) setErr(problem);
    else router.push(isFriend ? '/friends' : '/friends/join?from=play');
  };

  return (
    <div className="mb-5 rounded-lg bg-teal-tint p-5 text-left">
      <p className="font-heading text-card font-extrabold tracking-[-0.02em] text-ink">{done ? '내 기록에 저장돼 있어요' : '이 결과를 저장할까요?'}</p>
      <p className="mt-1.5 mb-4 text-sm leading-relaxed text-ink-soft">
        {isFriend ? '저장한 코스와 함께 내 기록에서 볼 수 있어요.' : '우리 아이 이름이 들어간 여행자 카드를 만들고, 가고 싶은 코스도 모아 둘 수 있어요. 가입은 무료예요.'}
      </p>
      <button type="button" onClick={save} disabled={status === 'loading'} className="min-h-12 w-full rounded-full bg-teal-hover px-6 text-body font-bold text-white transition-colors duration-200 hover:bg-teal-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">
        {done ? '내 기록 보기' : isFriend ? '내 기록에 저장' : '무료로 저장하기'}
      </button>
      {err && <p role="alert" className="mt-2 text-sm text-orange-hover">{err}</p>}
    </div>
  );
}
