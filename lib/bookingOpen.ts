// 유료 예약(BookingFlow)을 받는 행사 id — 화면(예약 창 표시)과 서버(접수·메일 발송 허용)가 같은 값을 쓴다.
// 비어 있으면 공개 예약 접수 API는 모두 거부한다(닫힌 행사·없는 행사로 예약을 만들거나 메일을 보내는 남용 차단).
// 2027년 다음 유료 행사 전에 예약 시스템을 행사 공용으로 바꾼 뒤 여기에 id를 넣는다.
export const BOOKING_OPEN_IDS: number[] = [];

export const isBookingOpen = (eventId: unknown) => BOOKING_OPEN_IDS.includes(Number(eventId));
