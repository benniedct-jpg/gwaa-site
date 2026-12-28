-- 무료 회원(프렌즈) — 메이트쉽 members 와 일부러 분리한다(제휴 할인 QR·연회비 청구에 섞이지 않게).
-- Supabase SQL Editor에서 한 번 실행. 실행한 뒤 NEXT_PUBLIC_FRIENDS_ENABLED=1 로 화면을 켠다.
create table if not exists friends (
  id                 bigserial primary key,
  kakao_id           text not null unique,
  name               text,
  phone              text,
  pet_name           text,
  pet_breed          text,
  pet_birth          date,
  region             text,
  travel_type        text,                          -- lib/play/travelTypes.ts 코드
  saved_courses      text[] not null default '{}',  -- lib/travelCourses.ts id
  saved_vet          text,                          -- lib/nightVets.ts id
  marketing_opt_in   boolean not null default false,
  marketing_at       timestamptz,                   -- 광고 수신 동의·철회한 때
  terms_agreed_at    timestamptz not null,          -- 약관·개인정보·만 14세 이상 확인한 때
  source             text,                          -- 가입 경로: play·travel·direct
  created_at         timestamptz not null default now(),
  last_login_at      timestamptz not null default now()
);

-- 개인정보: 공개 정책 없음 → 서버 API(service_role)만 접근
alter table friends enable row level security;
