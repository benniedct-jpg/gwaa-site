import { cache } from 'react';
import { dbGet } from '@/lib/db/serverDB';
import { fetchStore } from '@/lib/db/serverFetch';
import type { ArchiveEvent, EventCard } from '@/types';

// 행사·지난 행사 기록 단건 조회 (서버 전용) — 상세 본문·메타데이터·구조화 데이터가 같은 값을 쓴다.
// 결과: 찾음(행) / 없음(null) / 조회 실패(예외). 일시적인 DB 오류를 "없는 행사(404)"로 굳히지 않으려고 구분한다.

const MAP: Record<string, string> = {
  image_data: 'imageData', image_data2: 'imageData2', tag_color: 'tagColor',
  link_text: 'linkText', date_text: 'date', location: 'loc', description: 'desc',
  pet_info: 'petInfo', type_label: 'typeLabel', is_partner: 'isPartner',
  is_main: 'isMain', cta_text: 'ctaText',
  start_date: 'startDate', end_date: 'endDate', seller_open: 'sellerOpen', survey_open: 'surveyOpen',
};
function fromDb(obj: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) out[MAP[k] ?? k] = v;
  return out;
}

function isConfigured() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  return !!(url && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function lookup<T extends { id?: number }>(table: 'event_cards' | 'archive_events', id: number): Promise<T | null> {
  if (!Number.isInteger(id) || id < 1) return null;
  if (!isConfigured()) {
    const all = await fetchStore<T>(table);
    return all.find((e) => e.id === id) ?? null;
  }
  let row: unknown = null;
  try { row = await dbGet(table, id); } catch { row = null; }
  if (row) return fromDb(row as Record<string, unknown>) as unknown as T;
  // 단건 조회가 비었을 때: 목록에도 없으면 진짜 없는 행사, 목록조차 비면 조회 실패로 본다
  const all = await fetchStore<T>(table);
  if (all.length === 0) throw new Error(`${table} 조회 실패`);
  return all.find((e) => e.id === id) ?? null;
}

export const getEventCard = cache((id: number) => lookup<EventCard>('event_cards', id));
export const getArchiveEvent = cache((id: number) => lookup<ArchiveEvent>('archive_events', id));

// 주소의 id 조각 정리: 숫자가 아니면 null, '0008'처럼 다른 표기면 정식 번호를 돌려준다
export function parseId(raw: string): { id: number; canonical: boolean } | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return { id, canonical: String(id) === raw };
}
