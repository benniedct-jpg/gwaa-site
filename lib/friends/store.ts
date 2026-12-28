'use client';

// 무료 회원 저장 상태 — 가입 전에는 이 휴대폰(localStorage), 가입 후에는 서버에 저장한다.
import { useEffect, useSyncExternalStore } from 'react';
import { cleanSaves, EMPTY_SAVES, FRIENDS_ENABLED, type Friend, type Saves } from '@/lib/friends/shared';

const GUEST_KEY = 'gwaa_friend_guest';

type State = { status: 'loading' | 'guest' | 'friend' | 'error'; friend: Friend | null; saves: Saves };
const LOADING: State = { status: 'loading', friend: null, saves: EMPTY_SAVES };

let state = LOADING;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const set = (next: State) => { state = next; listeners.forEach((l) => l()); };

function readGuest(): Saves {
  try { return cleanSaves(JSON.parse(localStorage.getItem(GUEST_KEY) ?? '{}')); } catch { return EMPTY_SAVES; }
}
function writeGuest(saves: Saves) {
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(saves)); } catch { /* 저장이 막힌 브라우저 — 화면 상태만 유지 */ }
}
export function clearGuest() {
  try { localStorage.removeItem(GUEST_KEY); } catch { /* noop */ }
}

const asFriend = (f: Friend): State => ({ status: 'friend', friend: f, saves: cleanSaves(f) });

export function loadFriend(force = false): Promise<void> {
  if (!FRIENDS_ENABLED) return Promise.resolve();
  if (!loading || force) {
    loading = fetch('/api/friends/me', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const { friend } = (await r.json()) as { friend: Friend | null };
        set(friend ? asFriend(friend) : { status: 'guest', friend: null, saves: readGuest() });
      })
      .catch(() => { loading = null; set({ ...LOADING, status: 'error' }); });
  }
  return loading;
}

export function useFriend(): State {
  const s = useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => state,
    () => LOADING,
  );
  useEffect(() => { void loadFriend(); }, []);
  return s;
}

/** 바뀐 항목만 저장. 실패하면 화면을 되돌리고 안내 문구를 돌려준다(성공이면 null). */
export async function updateFriend(patch: Partial<Friend>): Promise<string | null> {
  const before = state;
  if (before.status === 'guest') {
    const saves = cleanSaves({ ...before.saves, ...patch });
    writeGuest(saves);
    set({ ...before, saves });
    return null;
  }
  if (before.status !== 'friend' || !before.friend) return '잠시 후 다시 시도해 주세요.';
  set(asFriend({ ...before.friend, ...patch }));
  try {
    const r = await fetch('/api/friends/me', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch),
    });
    const d = (await r.json().catch(() => ({}))) as { friend?: Friend; error?: string };
    if (!r.ok) { set(before); return d.error ?? '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    if (d.friend) set(asFriend(d.friend));
    return null;
  } catch {
    set(before);
    return '인터넷 연결을 확인하고 다시 시도해 주세요.';
  }
}
