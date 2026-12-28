'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { FRIENDS_ENABLED } from '@/lib/friends/shared';
import { updateFriend, useFriend } from '@/lib/friends/store';

// 코스·동네 병원 저장 버튼. 가입 전이면 이 휴대폰에 담아 두고 무료 가입으로 안내한다.
export default function SaveButton(props: { kind: 'course' | 'vet'; id: string; label: string; className?: string }) {
  return FRIENDS_ENABLED ? <Button {...props} /> : null;
}

function Button({ kind, id, label, className = '' }: { kind: 'course' | 'vet'; id: string; label: string; className?: string }) {
  const { status, saves } = useFriend();
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const saved = kind === 'course' ? saves.saved_courses.includes(id) : saves.saved_vet === id;

  const toggle = async () => {
    setErr('');
    setBusy(true);
    const problem = await updateFriend(
      kind === 'course'
        ? { saved_courses: saved ? saves.saved_courses.filter((c) => c !== id) : [...saves.saved_courses, id] }
        : { saved_vet: saved ? null : id },
    );
    setBusy(false);
    if (problem) setErr(problem);
    else if (status === 'guest' && !saved) router.push('/friends/join?from=travel');
  };

  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <div className={className}>
      <button
        type="button"
        onClick={toggle}
        disabled={status === 'loading' || busy}
        aria-pressed={saved}
        aria-label={`${label} ${saved ? '저장 취소' : '저장'}`}
        className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border px-5 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${saved ? 'border-teal-tint bg-teal-tint text-teal-deep' : 'border-line bg-white text-ink hover:border-teal hover:text-teal-deep'}`}
      >
        <Icon className="size-4" aria-hidden />
        {saved ? '저장했어요' : kind === 'course' ? '이 코스 저장' : '우리 동네 병원으로 저장'}
      </button>
      {err && <p role="alert" className="mt-2 text-sm text-orange-hover">{err}</p>}
    </div>
  );
}
