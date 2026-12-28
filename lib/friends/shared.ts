// 무료 회원(프렌즈) — 서버·화면 공용 정의와 입력값 정리
import { getType } from '@/lib/play/travelTypes';
import { COURSES } from '@/lib/travelCourses';
import { NIGHT_VETS } from '@/lib/nightVets';

/** 이 값이 1일 때만 무료 회원 화면과 API가 열린다. 켜기 전에 supabase/friends.sql 실행 필요. */
export const FRIENDS_ENABLED = process.env.NEXT_PUBLIC_FRIENDS_ENABLED === '1';

/** 무료 회원 이름(가칭) — 바꿀 때 여기만 고친다 */
export const FRIENDS_NAME = '프렌즈';

export type Saves = { travel_type: string | null; saved_courses: string[]; saved_vet: string | null };
export type Friend = Saves & {
  name: string | null; pet_name: string | null; pet_breed: string | null; pet_birth: string | null;
  region: string | null; marketing_opt_in: boolean;
};

export const EMPTY_SAVES: Saves = { travel_type: null, saved_courses: [], saved_vet: null };

/** 브라우저·쿠키에서 온 저장값에서 실제로 있는 유형·코스·병원만 남긴다 */
export function cleanSaves(v: unknown): Saves {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const courses = Array.isArray(o.saved_courses) ? o.saved_courses : [];
  return {
    travel_type: typeof o.travel_type === 'string' ? getType(o.travel_type)?.code ?? null : null,
    saved_courses: COURSES.map((c) => c.id).filter((id) => courses.includes(id)),
    saved_vet: NIGHT_VETS.find((h) => h.id === o.saved_vet)?.id ?? null,
  };
}

export const FRIEND_REGIONS = ['원주', '춘천', '강릉', '그 밖의 강원', '강원 밖'];

/** 받침에 따라 이름 뒤 조사를 고른다: 봄이+랑, 콩+이랑 */
export function withParticle(word: string, afterConsonant: string, afterVowel: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code < 11172 && code % 28 ? afterConsonant : afterVowel);
}
