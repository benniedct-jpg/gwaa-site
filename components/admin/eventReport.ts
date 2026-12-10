'use client';

import type { EventCard } from '@/types';
import type { Booking, Seller, SurveyRow } from './shared';

// 행사 결과 엑셀 — 결과보고·정산용 집계. 개인정보(이름·연락처·이메일)는 넣지 않는다(명단이 필요하면 예약 CSV 사용).
type Cell = { value: string | number | null; fontWeight?: 'bold'; backgroundColor?: string; type?: NumberConstructor | StringConstructor } | null;
const H = (v: string): Cell => ({ value: v, fontWeight: 'bold', backgroundColor: '#EDFAF8' });
const T = (v: string | null | undefined): Cell => ({ value: v ?? '', type: String });
// 자유응답에 적힌 연락처·이메일은 가린다
const mask = (v: string) => v.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[이메일]').replace(/0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}/g, '[연락처]');
const N = (v: number | null | undefined): Cell => (v == null || Number.isNaN(v) ? { value: '', type: String } : { value: v, type: Number });

const TYPE_LABEL: Record<string, string> = { day: '당일권', two: '숙박(2인)', one: '숙박(1인)', room: '객실 배정', class: '클래스' };

export async function downloadEventReport(ev: EventCard, bookings: Booking[], sellers: Seller[], survey: SurveyRow[]) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const mine = bookings.filter((b) => String(b.event_id) === String(ev.id));
  const paid = mine.filter((b) => b.status === 'paid');
  const sum = (a: Booking[], k: 'headcount' | 'amount') => a.reduce((n, b) => n + (Number(b[k]) || 0), 0);
  const arrived = paid.filter((b) => b.checked_in_at).length;
  const sel = sellers.filter((s) => String(s.event_id) === String(ev.id));
  const sv = survey.filter((r) => String((r as { event_id?: unknown }).event_id) === String(ev.id));
  const avg = (k: string) => {
    const v = sv.map((r) => Number((r as Record<string, unknown>)[k])).filter((n) => n >= 1 && n <= 5);
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : null;
  };

  // 1) 요약
  const summary: Cell[][] = [
    [H('항목'), H('값'), H('비고')],
    [T('행사명'), T(ev.title), null],
    [T('일시'), T(ev.date || [ev.startDate, ev.endDate].filter(Boolean).join(' ~ ')), null],
    [T('장소'), T(ev.loc), null],
    [T('예약 확정 건수'), N(paid.length), T('입금 확정 기준')],
    [T('참가 인원(예약)'), N(sum(paid, 'headcount')), T('확정 예약의 인원 합계')],
    [T('예약 매출(원)'), N(sum(paid, 'amount')), T('홈페이지 결제·입금 확정분. 현장 결제 제외')],
    [T('취소 건수'), N(mine.filter((b) => b.status === 'cancelled').length), null],
    [T('현장 입장 체크'), N(arrived), T(paid.length ? `확정 대비 ${Math.round((arrived / paid.length) * 100)}%` : '')],
    [T('셀러 승인'), N(sel.filter((s) => s.status === 'approved').length), T(`신청 ${sel.length}건`)],
    [T('만족도 응답 수'), N(sv.length), null],
    [T('전체 만족도(5점)'), N(avg('overall')), null],
    [T('재방문 의향(5점)'), N(avg('revisit')), null],
    [T('작성일'), T(new Date().toLocaleDateString('ko-KR')), T('강원도반려동물협회 관리자 자동 생성')],
  ];

  // 2) 유형별
  const types = [...new Set(paid.map((b) => b.booking_type || '기타'))];
  const byType: Cell[][] = [[H('유형'), H('확정 건수'), H('인원'), H('금액(원)')],
    ...types.map((t) => { const a = paid.filter((b) => (b.booking_type || '기타') === t); return [T(TYPE_LABEL[t] ?? t), N(a.length), N(sum(a, 'headcount')), N(sum(a, 'amount'))]; }),
    [H('합계'), N(paid.length), N(sum(paid, 'headcount')), N(sum(paid, 'amount'))]];

  // 3) 셀러(상호·분류·품목·상태만)
  const st: Record<string, string> = { approved: '승인', pending: '대기', waitlist: '예비', rejected: '반려' };
  const sellerRows: Cell[][] = [[H('상호명'), H('분류'), H('품목'), H('상태')],
    ...sel.map((s) => [T(s.brand_name), T(s.category), T(s.items), T(st[s.status] ?? s.status)])];

  // 4) 만족도(문항 평균 + 응답 — 연락처 제외)
  const q: [string, string][] = [['전체 만족도', 'overall'], ['재방문 의향', 'revisit'], ['프로그램·공연', 'rating_program'], ['부스·체험', 'rating_booth'], ['편의시설', 'rating_facility'], ['안전·운영', 'rating_safety']];
  const surveyRows: Cell[][] = [[H('문항'), H('평균(5점)'), null, null, null, null],
    ...q.map(([l, k]) => [T(l), N(avg(k)), null, null, null, null]),
    [null, null, null, null, null, null],
    [H('응답일'), H('전체'), H('참여 프로그램'), H('거주 지역'), H('좋았던 점'), H('개선할 점')],
    ...sv.map((r) => { const x = r as Record<string, unknown>; return [T(x.created_at ? new Date(String(x.created_at)).toLocaleDateString('ko-KR') : ''), N(Number(x.overall) || null), T(String(x.programs ?? '')), T(String(x.region ?? '')), T(mask(String(x.liked ?? ''))), T(mask(String(x.improve ?? '')))]; })];

  const name = `GWAA_결과_${(ev.title || '행사').replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 40)}.xlsx`;
  await writeXlsxFile([
    { sheet: '요약', data: summary, columns: [{ width: 18 }, { width: 40 }, { width: 34 }] },
    { sheet: '유형별', data: byType, columns: [{ width: 16 }, { width: 12 }, { width: 10 }, { width: 14 }] },
    { sheet: '셀러', data: sellerRows, columns: [{ width: 24 }, { width: 14 }, { width: 40 }, { width: 8 }] },
    { sheet: '만족도', data: surveyRows, columns: [{ width: 14 }, { width: 10 }, { width: 30 }, { width: 14 }, { width: 40 }, { width: 40 }] },
  ]).toFile(name);
}
