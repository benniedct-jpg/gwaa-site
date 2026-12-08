'use client';

import { track } from '@vercel/analytics';

// 전환 단계 기록 — Vercel Web Analytics(Pro, 사용자 지정 이벤트) + Microsoft Clarity 이벤트에 함께 남긴다.
// 개인정보(이름·연락처·이메일)는 절대 넣지 않는다.
type Props = Record<string, string | number | boolean | null>;

export function trackStep(name: string, props?: Props) {
  try { track(name, props); } catch { /* noop */ }
  try {
    const c = (window as unknown as { clarity?: (...a: unknown[]) => void }).clarity;
    c?.('event', name);
  } catch { /* noop */ }
}
