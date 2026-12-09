// CSV 한 칸 — 따옴표 이스케이프 + 수식 주입 방지.
// 공백·제어문자 뒤에 = + - @ 가 오거나, 탭·줄바꿈으로 시작하면 앞에 '를 붙여 엑셀이 수식으로 실행하지 못하게 한다.
export function csvCell(c: unknown): string {
  let v = String(c ?? '');
  if (/^[\s\u0000-\u001f 　﻿]*[=+\-@]/.test(v) || /^[\t\r\n]/.test(v)) v = "'" + v;
  return `"${v.replace(/"/g, '""')}"`;
}
