// 협회 기본 사실 — 해가 바뀌면 자동으로 따라 바뀌어야 하는 숫자는 여기서 계산한다.
export const FOUNDED_YEAR = 2021;

/** 2021년 첫 행사부터 올해(한국 시간)까지 몇 년째인지. 2026년 → 6 */
export function yearsRunning(now: Date = new Date()): number {
  const kstYear = new Date(now.getTime() + 9 * 3600 * 1000).getUTCFullYear();
  return kstYear - FOUNDED_YEAR + 1;
}
