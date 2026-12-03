import { db } from '@/lib/bookingsDb';

// 결제 1건(paymentId)이 이미 다른 용도로 쓰였는지 확인한다.
// 클래스 추가결제·현장 클래스·멤버십 가입·입장권 결제가 모두 "PAID + 금액 일치"만 보므로,
// 같은 결제 번호를 다른 예약·다른 용도에 다시 내밀어 혜택을 중복으로 받는 것을 막는다.
// except.bookingId: 같은 예약에 대한 재전송(멱등 처리)은 호출부가 따로 처리하므로 제외.
export async function paymentAlreadyUsed(paymentId: string, except?: { bookingId?: number }): Promise<boolean> {
  // 1) 클래스 결제로 쓰인 적이 있는가
  const cls = await db().from('bookings').select('id').contains('class_payment_ids', [paymentId]).limit(5);
  if ((cls.data as { id: number }[] | null)?.some((r) => r.id !== except?.bookingId)) return true;
  // 2) 입장권(예약) 결제 키 / 주문번호로 쓰인 적이 있는가
  const key = await db().from('bookings').select('id').or(`payment_key.eq.${paymentId},order_id.eq.${paymentId}`).limit(1);
  if (key.data?.length) return true;
  // 3) 멤버십 가입 결제로 쓰인 적이 있는가
  const mem = await db().from('members').select('id').eq('note', `pay:${paymentId}`).limit(1);
  if (mem.data?.length) return true;
  return false;
}

/** paymentId 형식 검증 — 영숫자만(클라이언트 생성 규칙과 동일). 필터 문자열 삽입 방지. */
export function validPaymentId(v: unknown): v is string {
  return typeof v === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(v);
}
