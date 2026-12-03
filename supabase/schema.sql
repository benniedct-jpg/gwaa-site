-- GWAA Database Schema
-- Run this in Supabase SQL Editor

-- Hero Images (fixed 3 slots)
create table if not exists hero_images (
  id   integer primary key,
  image_data text
);
insert into hero_images (id) values (1),(2),(3) on conflict do nothing;

-- Activity Cards
create table if not exists activity_cards (
  id          bigserial primary key,
  "order"     bigint default 0,
  image_data  text,
  tag         text,
  tag_color   text default 'green',
  icon        text,
  title       text,
  description text,
  link        text,
  link_text   text
);

-- Event Cards
create table if not exists event_cards (
  id          bigserial primary key,
  "order"     bigint default 0,
  image_data  text,
  images      text[] default '{}',
  title       text,
  date_text   text,
  location    text,
  description text,
  content     text,
  status      text default 'upcoming',
  link        text,
  benefit     text,
  cta_text    text default '신청하기 →'
);

-- Archive Events
create table if not exists archive_events (
  id          bigserial primary key,
  "order"     bigint default 0,
  feat        boolean default false,
  year        integer,
  title       text,
  location    text,
  ppl         text,
  date_text   text,
  place       text,
  part        text,
  organizer   text,
  description text,
  image_data  text,
  image_data2 text,
  images      text[] default '{}'
);

-- Travel Places
create table if not exists travel_places (
  id          bigserial primary key,
  "order"     bigint default 0,
  region      text,
  type        text,
  type_label  text,
  name        text,
  icon        text,
  address     text,
  feature     text,
  description text,
  pet_info    text,
  hours       text,
  price       text,
  is_partner  boolean default false,
  image_data  text,
  map_url     text
);

-- Mateship Partners
create table if not exists mateship_partners (
  id          bigserial primary key,
  "order"     bigint default 0,
  name        text,
  region      text,
  type        text,
  discount    text,
  icon        text,
  gradient    text,
  link        text,
  image_data  text
);

-- Lookbook Items
create table if not exists lookbook_items (
  id          bigserial primary key,
  "order"     bigint default 0,
  image_data  text,
  label       text,
  link        text,
  is_main     boolean default false
);

-- Gallery Items
create table if not exists gallery_items (
  id          bigserial primary key,
  "order"     bigint default 0,
  image_data  text,
  caption     text,
  active      boolean default true
);

-- Page Hashtags
create table if not exists page_hashtags (
  page        text primary key,
  tags        text[] default '{}'
);

-- Newsletter Subscribers (개인정보 — 공개 읽기 없음)
create table if not exists subscribers (
  id          bigserial primary key,
  email       text,
  created_at  text
);

-- 행사 오픈 알림 신청 (개인정보 — 공개 읽기 없음, 서비스롤 전용. 발송은 /api/admin/sms audience='alerts')
create table if not exists event_alerts (
  id            bigserial primary key,
  event_id      bigint not null,
  name          text,
  phone         text not null,
  subscribe_all boolean default false,   -- [선택] 상시 행사 소식 구독 (광고성 발송 시 (광고)+수신거부 필수)
  created_at    timestamptz default now(),
  notified_at   timestamptz,
  opted_out_at  timestamptz              -- /unsubscribe 로 구독 해제한 시각
);
create unique index if not exists event_alerts_event_phone_idx on event_alerts (event_id, phone);
alter table event_alerts enable row level security;

-- Applications (메이트쉽·교육 신청 · 개인정보 — 공개 읽기 없음)
create table if not exists applications (
  id          bigserial primary key,
  name        text,
  phone       text,
  email       text,
  course      text,
  region      text,
  message     text,
  created_at  text
);

-- Bookings (행사 예약 · 개인정보 — 공개 읽기 없음, 잔여석은 전용 API가 site/dates만 노출)
create table if not exists bookings (
  id            bigserial primary key,
  event_id      integer,
  booking_type  text,
  booking_label text,
  date_label    text,
  booking_dates text[] default '{}',
  zone          text,
  site          text,
  headcount     integer,
  tshirt_sizes  text[] default '{}',
  name          text,
  phone         text,
  email         text,
  pet_name      text,
  pet_breed     text,
  pet_age       text,
  pet_vaccine   text,
  request       text,
  amount        integer,
  status        text default 'pending',
  created_at    text,
  order_id      text,
  ticket_token  text,
  payment_key   text,
  paid_at       text,
  checked_in_at text,
  checkin_count integer default 0
);
create index if not exists bookings_event_site_idx on bookings (event_id, site);
create unique index if not exists bookings_ticket_token_idx on bookings (ticket_token) where ticket_token is not null;
create index if not exists bookings_order_id_idx on bookings (order_id);

-- Enable Row Level Security (public read, authenticated write)
alter table hero_images      enable row level security;
alter table activity_cards   enable row level security;
alter table event_cards      enable row level security;
alter table archive_events   enable row level security;
alter table travel_places    enable row level security;
alter table mateship_partners enable row level security;
alter table lookbook_items   enable row level security;
alter table gallery_items    enable row level security;
alter table page_hashtags    enable row level security;
-- 개인정보 테이블: RLS 켜되 공개 정책 없음 → anon 접근 차단, 서버 API의 service_role만 접근
alter table subscribers      enable row level security;
alter table applications     enable row level security;
alter table bookings         enable row level security;

-- Public read policies
create policy "public read hero"        on hero_images         for select using (true);
create policy "public read activity"    on activity_cards      for select using (true);
create policy "public read events"      on event_cards         for select using (true);
create policy "public read archive"     on archive_events      for select using (true);
create policy "public read travel"      on travel_places       for select using (true);
create policy "public read mateship"    on mateship_partners   for select using (true);
create policy "public read lookbook"    on lookbook_items      for select using (true);
create policy "public read gallery"     on gallery_items       for select using (true);
create policy "public read hashtags"    on page_hashtags       for select using (true);

-- Full access policies (using service key from admin API routes)
create policy "service all hero"        on hero_images         for all using (true);
create policy "service all activity"    on activity_cards      for all using (true);
create policy "service all events"      on event_cards         for all using (true);
create policy "service all archive"     on archive_events      for all using (true);
create policy "service all travel"      on travel_places       for all using (true);
create policy "service all mateship"    on mateship_partners   for all using (true);
create policy "service all lookbook"    on lookbook_items      for all using (true);
create policy "service all gallery"     on gallery_items       for all using (true);
create policy "service all hashtags"    on page_hashtags       for all using (true);
