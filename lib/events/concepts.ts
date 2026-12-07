// 행사별 콘셉트 — 틀은 같고 '색·말·소품 하나'만 바꾼다 (수현 승인 2026-12-07)
// accent: 공식 포스터 대표색(칩 바탕 연한 색의 원료) · ink: 글자색(연한 바탕 위 대비 4.5:1 이상 확인)
// label: '프로그램' 칸 이름 · tagline: 히어로 제목 아래 한 줄 (문구: 코덱스, 작업기록/codex-행사컨셉-문구.md)
// 콘셉트가 없는 행사는 기본(협회 청록)으로 보인다. 새 행사는 한 줄 추가하면 끝.
import copy from './concept-copy.json';

export type ConceptIcon = 'campus' | 'train' | 'camp' | 'medal' | 'leaf' | 'bell' | 'flag' | 'flower' | 'shield' | 'walk';
export type EventConcept = { accent?: string; ink?: string; icon: ConceptIcon; label?: string; tagline?: string };

const OLIMPET = { icon: 'medal' as const };
const HAPPY = { accent: '#22a13d', ink: '#1b6e32', icon: 'walk' as const };

const BASE: Record<string, EventConcept> = {
  'arc-1': { accent: '#e88429', ink: '#8f4a0e', icon: 'campus' },
  'ev-8': { accent: '#7a4731', ink: '#6b3d29', icon: 'train' },
  'ev-3': { accent: '#e6dc1f', ink: '#4f4b0c', icon: 'camp' },
  'ev-4': { ...OLIMPET, accent: '#e16023', ink: '#a8401a' },
  'arc-24': { ...OLIMPET, accent: '#eace24', ink: '#7a4a22' },
  'arc-8': { ...OLIMPET, accent: '#3fd6c4', ink: '#822811' },
  'arc-13': { ...OLIMPET, accent: '#5aa54b', ink: '#2f6b26' },
  'ev-5': { accent: '#65a5a1', ink: '#2c6a66', icon: 'leaf' },
  'arc-16': { icon: 'bell' },
  'arc-15': { accent: '#dd3d25', ink: '#a82a16', icon: 'flag' },
  'arc-5': { accent: '#cb7a93', ink: '#94405c', icon: 'flower' },
  'arc-4': { icon: 'shield' },
  'arc-6': HAPPY,
  'arc-17': HAPPY,
  'ev-7': HAPPY,
};

export function conceptFor(key: string): EventConcept | undefined {
  const b = BASE[key];
  if (!b) return undefined;
  return { ...b, ...(copy as Record<string, { label?: string; tagline?: string }>)[key] };
}
