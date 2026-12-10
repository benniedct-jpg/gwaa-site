import { db, supaConfigured } from '@/lib/bookingsDb';
import { sendAlimtalk } from '@/lib/kakao';
import { sendSms, smsConfigured } from '@/lib/sms';
import { isQuietHoursKST } from '@/lib/newsletter';
import { flagSendFailure } from '@/lib/systemAlert';
import { siteUrl } from '@/lib/email';

// 행사 안내 자동 발송 — 수현 지시 없이 데이터 변화·시각으로 보낸다. (2026-12-09 코덱스 회의: 작업기록/codex-알림자동화-회의.md)
//
// 흐름: cron(/api/cron/event-notify, 10분마다) → scan*()이 대상을 event_notifications 큐에 적재(dedupe_key unique로 중복 차단)
//       → processQueue()가 발송. 실패는 재시도(최대 3회), 설정·잔액 문제는 'held'로 두고 오늘 할 일에 경고.
// 모드: NOTIFY_MODE=live 일 때만 실제 발송. 그 외(기본)는 드라이런 — 큐에 쌓고 상태 'held'(dry-run)로 남긴다.
// 시작 시점(NOTIFY_SINCE) 이전 예약은 소급 발송하지 않는다.

export const NOTIFY_SINCE = process.env.NOTIFY_SINCE || '2026-12-09T18:00:00+09:00';

type Kind = 'receipt' | 'confirmed' | 'day_before' | 'open' | 'renew';

// 뿌리오에 등록·심사 요청한 원문과 똑같아야 한다(공백·줄바꿈 포함).
export const TEMPLATES: Record<Exclude<Kind, 'open' | 'renew'>, { name: string; env: string; content: string; vars: string[] }> = {
  receipt: {
    name: '행사신청접수', env: 'KAKAO_TPL_RECEIPT', vars: ['이름', '행사명', '일시', '금액', '입금기한'],
    content: '#{이름}님, 신청하신 #{행사명} 접수가 완료되었어요.\n일시: #{일시}\n참가비 #{금액}원을 #{입금기한}까지 아래 계좌로 입금해 주세요. 입금 확인 후 신청이 확정돼요.\nNH농협 301-0318-0756-61\n예금주: 사단법인 강원도반려동물협회\n문의: 033-813-0333',
  },
  confirmed: {
    name: '행사신청확정', env: 'KAKAO_TPL_CONFIRMED', vars: ['이름', '행사명', '일시', '장소'],
    content: '#{이름}님, 신청하신 #{행사명}의 결제 또는 입금이 확인되어 신청이 확정되었어요.\n일시: #{일시}\n장소: #{장소}\n문의: 033-813-0333',
  },
  day_before: {
    name: '행사전날안내', env: 'KAKAO_TPL_DAYBEFORE', vars: ['이름', '행사명', '일시', '장소', '준비물'],
    content: '#{이름}님, 신청하신 #{행사명} 행사 일정을 안내해 드려요.\n일시: #{일시}\n장소: #{장소}\n준비물: #{준비물}\n반려견과 함께 오실 때는 목줄을 착용하고 배변봉투를 준비해 주세요.\n문의: 033-813-0333',
  },
};

// 오픈 알림 문자 — 신청자가 그 행사 소식을 받겠다고 동의한 건. 광고성으로 보고 (광고)·수신거부 표기, 21~08시 보류.
const openSms = (title: string, link: string) =>
  `(광고) [강원도반려동물협회]\n알림 신청하신 「${title}」 모집이 시작됐어요.\n신청: ${link}\n무료거부 gwaa.or.kr/unsubscribe`;

// 회원 갱신 안내(정보성 문자) — 문구: 코덱스(작업기록/codex-회원갱신-문구.md). 자동결제(빌링키) 회원은 정기청구가 처리하므로 제외.
const RENEW_TEXT: Record<'d30' | 'd7', string> = {
  d30: '[강원도반려동물협회]\n{이름}님, 회원 멤버십이 {만료일}에 만료될 예정이에요.\n계속 이용을 원하시면 만료 전에 갱신해 주세요.\n갱신 페이지: {링크}',
  d7: '[강원도반려동물협회]\n{이름}님, 회원 멤버십 만료일({만료일})이 7일 남았어요.\n계속 이용을 원하시면 만료 전에 갱신해 주세요.\n갱신 페이지: {링크}',
};
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(이름|만료일|링크)\}/g, (_, k: string) => v[k] ?? '');

const live = () => process.env.NOTIFY_MODE === 'live';
const KST = 9 * 60 * 60 * 1000;
const kstYmd = (d: Date) => new Date(d.getTime() + KST).toISOString().slice(0, 10);
const normPhone = (v: unknown) => String(v ?? '').replace(/\D/g, '');
const firstName = (v: unknown) => String(v ?? '').split('/')[0].trim() || '보호자';
const won = (n: unknown) => Number(n ?? 0).toLocaleString('ko-KR');
const md = (d: Date) => { const k = new Date(d.getTime() + KST); return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`; };

type Ev = { id: number; title: string; date_text?: string | null; location?: string | null; start_date?: string | null; end_date?: string | null; status?: string | null; link?: string | null; prep_items?: string | null };
type Row = Record<string, unknown>;

export const render = (content: string, vars: Record<string, string>) =>
  content.replace(/#\{([^}]+)\}/g, (_, k: string) => vars[k] ?? '');

async function events(): Promise<Map<number, Ev>> {
  const { data } = await db().from('event_cards').select('id,title,date_text,location,start_date,end_date,status,link,prep_items');
  return new Map(((data as Ev[]) ?? []).map((e) => [Number(e.id), e]));
}

// 행사 안내에 필요한 값이 빠졌으면 무엇이 빠졌는지
function missing(ev: Ev | undefined, kind: Kind): string[] {
  if (!ev) return ['행사 정보'];
  const m: string[] = [];
  if (!ev.date_text?.trim()) m.push('날짜 표기');
  if ((kind === 'confirmed' || kind === 'day_before') && !ev.location?.trim()) m.push('장소');
  if (kind === 'day_before' && !ev.prep_items?.trim()) m.push('준비물');
  if (kind === 'day_before' && !ev.start_date) m.push('시작일');
  return m;
}

async function enqueue(rows: Row[]) {
  if (!rows.length) return 0;
  // dedupe_key unique — 이미 있으면 무시(중복 발송 차단)
  const { data, error } = await db().from('event_notifications').upsert(rows, { onConflict: 'dedupe_key', ignoreDuplicates: true, defaultToNull: false }).select('id');
  if (error) throw new Error(`큐 적재 실패: ${error.message}`);
  return (data as Row[] | null)?.length ?? 0;
}

// ① 접수(계좌이체 대기) ② 확정(결제·입금 완료)
async function scanBookings(evs: Map<number, Ev>) {
  const { data } = await db().from('bookings')
    .select('id,event_id,name,phone,amount,status,pay_method,created_at,paid_at')
    .gte('created_at', NOTIFY_SINCE).in('status', ['pending', 'paid']);
  const rows: Row[] = [];
  for (const b of (data as Row[]) ?? []) {
    const phone = normPhone(b.phone);
    if (!/^01\d{8,9}$/.test(phone)) continue;
    const ev = evs.get(Number(b.event_id));
    const base = { channel: 'alimtalk', event_id: String(b.event_id ?? ''), booking_id: String(b.id), phone, name: firstName(b.name) };
    if (b.status === 'pending' && b.pay_method === 'transfer') {
      const due = new Date(new Date(String(b.created_at)).getTime() + 3 * 86400000);
      rows.push({ ...base, kind: 'receipt', dedupe_key: `receipt:${b.id}`,
        variables: { 이름: base.name, 행사명: ev?.title ?? '', 일시: ev?.date_text ?? '', 금액: won(b.amount), 입금기한: md(due) },
        ...(missing(ev, 'receipt').length ? { status: 'held', last_error: `행사 정보 누락: ${missing(ev, 'receipt').join(', ')}` } : {}) });
    }
    if (b.status === 'paid') {
      rows.push({ ...base, kind: 'confirmed', dedupe_key: `confirmed:${b.id}`,
        variables: { 이름: base.name, 행사명: ev?.title ?? '', 일시: ev?.date_text ?? '', 장소: ev?.location ?? '' },
        ...(missing(ev, 'confirmed').length ? { status: 'held', last_error: `행사 정보 누락: ${missing(ev, 'confirmed').join(', ')}` } : {}) });
    }
  }
  return enqueue(rows);
}

// ③ 행사 전날 — 내일 시작하는 행사의 확정 예약자 (07:30 KST 이후 적재)
async function scanDayBefore(evs: Map<number, Ev>, now: Date) {
  const kstHour = new Date(now.getTime() + KST).getUTCHours();
  if (kstHour < 7 || (kstHour === 7 && new Date(now.getTime() + KST).getUTCMinutes() < 30)) return 0;
  const tomorrow = kstYmd(new Date(now.getTime() + 86400000));
  const targets = [...evs.values()].filter((e) => e.start_date === tomorrow && e.status !== 'ended');
  let n = 0;
  for (const ev of targets) {
    const miss = missing(ev, 'day_before');
    if (miss.length) await flagSendFailure('행사 전날 안내', '', `「${ev.title}」 내일 시작인데 ${miss.join(', ')}이(가) 비어 있어 안내를 보내지 못해요. 관리자 > 행사에서 채워 주세요.`);
    const { data } = await db().from('bookings').select('id,name,phone').eq('event_id', ev.id).eq('status', 'paid');
    const seen = new Set<string>();
    const rows: Row[] = [];
    for (const b of (data as Row[]) ?? []) {
      const phone = normPhone(b.phone);
      if (!/^01\d{8,9}$/.test(phone) || seen.has(phone)) continue; seen.add(phone);
      rows.push({ kind: 'day_before', channel: 'alimtalk', dedupe_key: `day_before:${ev.id}:${phone}`, event_id: String(ev.id), booking_id: String(b.id), phone, name: firstName(b.name),
        variables: { 이름: firstName(b.name), 행사명: ev.title, 일시: ev.date_text ?? '', 장소: ev.location ?? '', 준비물: ev.prep_items ?? '' },
        ...(miss.length ? { status: 'held', last_error: `행사 정보 누락: ${miss.join(', ')}` } : {}) });
    }
    n += await enqueue(rows);
  }
  return n;
}

// ④ 모집 오픈 — 신청 링크가 생긴(=모집 시작) 진행 전 행사의 오픈 알림 신청자
async function scanOpen(evs: Map<number, Ev>, now: Date) {
  const today = kstYmd(now);
  const open = [...evs.values()].filter((e) => e.status !== 'ended' && !!e.link?.trim() && (!e.end_date || e.end_date >= today));
  let n = 0;
  for (const ev of open) {
    const { data } = await db().from('event_alerts').select('id,phone,name').eq('event_id', ev.id).is('notified_at', null).is('opted_out_at', null);
    const rows: Row[] = ((data as Row[]) ?? []).map((a) => ({ kind: 'open', channel: 'sms', dedupe_key: `open:${ev.id}:${normPhone(a.phone)}`,
      event_id: String(ev.id), event_alert_id: String(a.id), phone: normPhone(a.phone), name: firstName(a.name), variables: { 행사명: ev.title, 링크: ev.link!.startsWith('http') ? ev.link! : `${siteUrl()}${ev.link!.startsWith('/') ? '' : '/'}${ev.link}` } }))
      .filter((r) => /^01\d{8,9}$/.test(String(r.phone)));
    n += await enqueue(rows);
  }
  return n;
}

// 만료 30일·7일 전(KST 날짜 기준) 활성 회원에게 갱신 안내 — 같은 만료일·같은 단계는 한 번만
async function scanRenew(now: Date) {
  const plus = (d: number) => kstYmd(new Date(now.getTime() + d * 86400000));
  const targets: Record<string, 'd30' | 'd7'> = { [plus(30)]: 'd30', [plus(7)]: 'd7' };
  const { data } = await db().from('members').select('id,name,phone,expires_at,status,billing_key')
    .eq('status', 'active').is('billing_key', null).in('expires_at', Object.keys(targets));
  const rows: Row[] = ((data as Row[]) ?? []).map((m) => {
    const exp = String(m.expires_at); const step = targets[exp];
    const [, mm, dd] = exp.split('-').map(Number);
    return { kind: 'renew', channel: 'sms', dedupe_key: `renew:${m.id}:${exp}:${step}`, phone: normPhone(m.phone), name: firstName(m.name),
      variables: { 단계: step, 회원id: String(m.id), 만료: exp, 이름: firstName(m.name), 만료일: `${mm}월 ${dd}일`, 링크: `${siteUrl().replace(/^https?:\/\//, '')}/membership/join` } };
  }).filter((r) => /^01\d{8,9}$/.test(String(r.phone)));
  return enqueue(rows);
}

const BACKOFF_MIN = [5, 30, 120];

async function processQueue(evs: Map<number, Ev>, now: Date) {
  const { data } = await db().from('event_notifications').select('*')
    .in('status', ['queued', 'failed', 'held']).lte('next_attempt_at', new Date().toISOString()).order('id').limit(200);
  const items = (data as Row[]) ?? [];
  const out = { sent: 0, held: 0, failed: 0, expired: 0 };
  const today = kstYmd(now);

  for (const it of items) {
    const id = it.id;
    const set = (patch: Row) => db().from('event_notifications').update(patch).eq('id', id);
    const ev = evs.get(Number(it.event_id));
    // 지난 행사 안내는 보내지 않는다
    if (ev && (ev.status === 'ended' || (ev.end_date && ev.end_date < today))) { await set({ status: 'expired', last_error: '행사 종료' }); out.expired++; continue; }

    const kind = it.kind as Kind;
    // 예약 상태가 바뀌었으면(입금 완료·취소) 그 안내는 더 이상 맞지 않음
    if ((kind === 'receipt' || kind === 'confirmed') && it.booking_id) {
      const { data: bk } = await db().from('bookings').select('status').eq('id', it.booking_id).maybeSingle();
      const st = (bk as Row | null)?.status;
      if ((kind === 'receipt' && st !== 'pending') || (kind === 'confirmed' && st !== 'paid')) { await set({ status: 'skipped', last_error: `예약 상태 ${st ?? '없음'}` }); continue; }
    }
    // 누락 정보 재확인(관리자가 채웠으면 변수 갱신 후 진행)
    if (kind !== 'open' && kind !== 'renew') {
      const miss = missing(ev, kind);
      if (miss.length) { await set({ status: 'held', last_error: `행사 정보 누락: ${miss.join(', ')}`, next_attempt_at: new Date(now.getTime() + 30 * 60000).toISOString() }); out.held++; continue; }
      const v = it.variables as Record<string, string>;
      it.variables = { ...v, 행사명: ev!.title, 일시: ev!.date_text ?? '', ...(v.장소 !== undefined ? { 장소: ev!.location ?? '' } : {}), ...(v.준비물 !== undefined ? { 준비물: ev!.prep_items ?? '' } : {}) };
    }

    if (!live()) { await set({ status: 'held', last_error: '드라이런(NOTIFY_MODE≠live) — 실제 발송 안 함', variables: it.variables, next_attempt_at: new Date(now.getTime() + 60 * 60000).toISOString() }); out.held++; continue; }

    let ok = false; let err = ''; let config = false;
    if (kind === 'renew') {
      if (isQuietHoursKST(now)) { await set({ status: 'held', last_error: '야간(21~08시) — 아침에 발송', next_attempt_at: new Date(now.getTime() + 30 * 60000).toISOString() }); out.held++; continue; }
      const v = it.variables as Record<string, string>;
      // 그사이 갱신했거나 탈퇴·만료됐으면 보내지 않는다
      const { data: m } = await db().from('members').select('status,expires_at,billing_key').eq('id', v.회원id).maybeSingle();
      if (!m || (m as Row).status !== 'active' || String((m as Row).expires_at) !== v.만료 || (m as Row).billing_key) { await set({ status: 'skipped', last_error: '이미 갱신·변경됨' }); continue; }
      if (!smsConfigured()) { config = true; err = '문자 설정 없음'; }
      else {
        const r = await sendSms([{ phone: String(it.phone), name: String(it.name) }], fill(RENEW_TEXT[v.단계 as 'd30' | 'd7'] ?? RENEW_TEXT.d30, v), '회원 갱신 안내');
        ok = r.sent > 0; err = r.errors.join(' / ');
      }
    } else if (kind === 'open') {
      if (isQuietHoursKST(now)) { await set({ status: 'held', last_error: '야간(21~08시) — 아침에 발송', next_attempt_at: new Date(now.getTime() + 30 * 60000).toISOString() }); out.held++; continue; }
      // 관리자가 수동으로 이미 보냈거나 수신거부했으면 생략
      const { data: al } = await db().from('event_alerts').select('notified_at,opted_out_at').eq('id', it.event_alert_id).maybeSingle();
      if (!al || (al as Row).notified_at || (al as Row).opted_out_at) { await set({ status: 'skipped', last_error: '이미 안내됨 또는 수신거부' }); continue; }
      if (!smsConfigured()) { config = true; err = '문자 설정 없음'; }
      else {
        const v = it.variables as Record<string, string>;
        const r = await sendSms([{ phone: String(it.phone), name: String(it.name) }], openSms(v.행사명, v.링크), '행사 모집 시작');
        ok = r.sent > 0; err = r.errors.join(' / ');
      }
    } else {
      const t = TEMPLATES[kind];
      const code = process.env[t.env];
      if (!code) { config = true; err = `템플릿 코드 미설정(${t.env}) — 카카오 심사 승인 후 등록`; }
      else {
        const r = await sendAlimtalk([{ phone: String(it.phone), name: String(it.name) }], code, render(t.content, it.variables as Record<string, string>));
        ok = r.sent > 0; err = r.errors.join(' / ');
      }
    }

    if (ok) {
      await set({ status: 'sent', sent_at: now.toISOString(), last_error: null, attempts: Number(it.attempts) + 1, variables: it.variables });
      if (kind === 'open' && it.event_alert_id) await db().from('event_alerts').update({ notified_at: now.toISOString() }).eq('id', it.event_alert_id);
      out.sent++;
      continue;
    }
    // 잔액·인증·설정 문제는 재시도 횟수를 쓰지 않고 보류(해결되면 자동 재개)
    const configLike = config || /잔액|충전|인증|IP|미설정|템플릿/.test(err);
    const attempts = Number(it.attempts) + (configLike ? 0 : 1);
    if (configLike) {
      await set({ status: 'held', last_error: err, next_attempt_at: new Date(now.getTime() + 60 * 60000).toISOString() });
      await flagSendFailure(kind === 'open' ? '행사 오픈 문자' : kind === 'renew' ? '회원 갱신 문자' : '카카오 알림톡', '', err);
      out.held++;
    } else if (attempts >= 3) {
      await set({ status: 'dead', attempts, last_error: err });
      await flagSendFailure(kind === 'open' ? '행사 오픈 문자' : kind === 'renew' ? '회원 갱신 문자' : '카카오 알림톡', String(it.phone), `${kind === 'renew' ? '회원 갱신 안내' : TEMPLATES[kind as Exclude<Kind, 'open' | 'renew'>]?.name ?? '오픈 알림'} 3회 실패 — ${err}`);
      out.failed++;
    } else {
      await set({ status: 'failed', attempts, last_error: err, next_attempt_at: new Date(now.getTime() + BACKOFF_MIN[attempts - 1] * 60000).toISOString() });
      out.failed++;
    }
  }
  return out;
}

export async function runEventNotify(now = new Date()) {
  if (!supaConfigured()) return { ok: false, error: 'Supabase 미설정' };
  const evs = await events();
  const queued = {
    bookings: await scanBookings(evs),
    dayBefore: await scanDayBefore(evs, now),
    open: await scanOpen(evs, now),
    renew: await scanRenew(now),
  };
  const processed = await processQueue(evs, now);
  return { ok: true, mode: live() ? 'live' : 'dry', queued, processed };
}
