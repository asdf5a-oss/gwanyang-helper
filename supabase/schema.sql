-- =====================================================================
--  관양중학교 스마트 학교생활 도우미 · Supabase 스키마
--  사용법: Supabase Dashboard → SQL Editor → 아래 전체를 붙여넣고 RUN
--  (한 번만 실행하면 앱이 바로 Supabase 모드로 동작합니다)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1) 수행평가
-- ---------------------------------------------------------------------
create table if not exists public.assessments (
  id          uuid primary key default gen_random_uuid(),
  grade       smallint not null check (grade between 1 and 3),
  subject     text not null,
  title       text not null,
  content     text not null default '',
  start_date  date not null,
  end_date    date not null,
  teacher     text,
  attachments jsonb not null default '[]'::jsonb,  -- [{ name, url, kind, size }]
  created_at  timestamptz not null default now()
);

create index if not exists assessments_grade_idx on public.assessments (grade);
create index if not exists assessments_subject_idx on public.assessments (subject);
create index if not exists assessments_end_date_idx on public.assessments (end_date);

-- ---------------------------------------------------------------------
-- 2) 학생회 소식 · 행사
-- ---------------------------------------------------------------------
create table if not exists public.council_posts (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  content    text not null default '',
  category   text not null default '공지' check (category in ('행사', '공지', '활동')),
  status     text not null default '예정' check (status in ('예정', '진행 중', '완료')),
  event_date date,
  author     text not null default '학생회',
  created_at timestamptz not null default now()
);

create index if not exists council_posts_status_idx on public.council_posts (status);
create index if not exists council_posts_event_date_idx on public.council_posts (event_date);

-- ---------------------------------------------------------------------
-- 3) 분실물
-- ---------------------------------------------------------------------
create table if not exists public.lost_found (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('찾아요', '습득했어요')),
  item_name   text not null,
  place       text not null default '',
  description text not null default '',
  photo_url   text,
  author      text not null default '익명',
  contact     text,
  storage     text,
  resolved    boolean not null default false,
  answer      text,
  answered_at timestamptz,
  created_at  timestamptz not null default now()
);

-- 기존 DB에 답변 칸만 더할 때
 alter table public.lost_found add column if not exists answer text;
 alter table public.lost_found add column if not exists answered_at timestamptz;

create index if not exists lost_found_kind_idx on public.lost_found (kind);
create index if not exists lost_found_resolved_idx on public.lost_found (resolved);
create index if not exists lost_found_created_idx on public.lost_found (created_at desc);

-- ---------------------------------------------------------------------
-- 4) 건의함
-- ---------------------------------------------------------------------
create table if not exists public.suggestions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  content     text not null default '',
  category    text not null default '기타' check (category in ('급식', '시설', '학교생활', '기타')),
  anonymous   boolean not null default true,
  grade       smallint check (grade between 1 and 3),
  nickname    text,
  secret      boolean not null default false,
  status      text not null default '검토중' check (status in ('검토중', '반영완료')),
  answer      text,
  answered_at timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists suggestions_status_idx on public.suggestions (status);
create index if not exists suggestions_created_idx on public.suggestions (created_at desc);

-- ---------------------------------------------------------------------
-- 5) 급식 만족도 투표 (기기당 날짜별 1표)
-- ---------------------------------------------------------------------
create table if not exists public.meal_votes (
  id         uuid primary key default gen_random_uuid(),
  meal_date  date not null,
  rating     text not null check (rating in ('최고예요', '괜찮아요', '아쉬워요')),
  voter_id   text not null,                       -- 기기(브라우저·PWA)별 고유 UUID (개인정보 아님)
  created_at timestamptz not null default now(),
  unique (meal_date, voter_id)                   -- 같은 날짜에 같은 기기는 1표만
);

create index if not exists meal_votes_date_idx on public.meal_votes (meal_date);
create index if not exists meal_votes_rating_idx on public.meal_votes (meal_date, rating);

-- ---------------------------------------------------------------------
-- 6) 희망 급식 메뉴 신청 · 투표 취합
-- ---------------------------------------------------------------------
create table if not exists public.meal_requests (
  id         uuid primary key default gen_random_uuid(),
  menu       text not null,
  reason     text not null default '',
  nickname   text,                                -- null 이면 익명
  status     text not null default '검토중' check (status in ('검토중', '영양사님 전달', '식단 반영')),
  created_at timestamptz not null default now()
);

-- 이전 버전에서 쓰던 득표 집계 컬럼은 아래 투표 이력 테이블로 옮깁니다.
alter table public.meal_requests drop column if exists votes;

create index if not exists meal_requests_status_idx on public.meal_requests (status);
create index if not exists meal_requests_created_idx on public.meal_requests (created_at desc);

-- 기기당 메뉴별 1표만 남기는 투표 이력 (중복·취소 반복 불가)
create table if not exists public.meal_request_votes (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.meal_requests (id) on delete cascade,
  voter_id   text not null,
  created_at timestamptz not null default now(),
  unique (request_id, voter_id)
);

create index if not exists meal_request_votes_request_idx on public.meal_request_votes (request_id);
create index if not exists meal_request_votes_created_idx on public.meal_request_votes (created_at desc);

-- =====================================================================
--  Row Level Security
--  · 읽기는 누구나(학생 포함) 가능
--  · 쓰기는 anon 키로도 가능하도록 열어 둔 "데모 정책"입니다.
--    실제 학교 운영에서는 Supabase Auth(선생님/학생회 계정)를 붙이고
--    아래 insert/update/delete 정책을 authenticated + 역할 조건으로 좁히세요.
-- =====================================================================
alter table public.assessments   enable row level security;
alter table public.council_posts enable row level security;
alter table public.lost_found    enable row level security;
alter table public.suggestions   enable row level security;
alter table public.meal_votes    enable row level security;
alter table public.meal_requests enable row level security;
alter table public.meal_request_votes enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['assessments', 'council_posts', 'lost_found', 'suggestions', 'meal_votes', 'meal_requests', 'meal_request_votes']
  loop
    execute format('drop policy if exists "%s_select_all" on public.%I', t, t);
    execute format('create policy "%s_select_all" on public.%I for select using (true)', t, t);

    execute format('drop policy if exists "%s_insert_all" on public.%I', t, t);
    execute format('create policy "%s_insert_all" on public.%I for insert with check (true)', t, t);

    execute format('drop policy if exists "%s_update_all" on public.%I', t, t);
    execute format('create policy "%s_update_all" on public.%I for update using (true) with check (true)', t, t);

    execute format('drop policy if exists "%s_delete_all" on public.%I', t, t);
    execute format('create policy "%s_delete_all" on public.%I for delete using (true)', t, t);
  end loop;
end $$;

-- =====================================================================
--  Storage 버킷 (수행평가 참고자료 · 분실물 사진)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true)
on conflict (id) do nothing;

drop policy if exists "attachments_read_all" on storage.objects;
create policy "attachments_read_all"
  on storage.objects for select
  using (bucket_id = 'attachments');

drop policy if exists "attachments_insert_all" on storage.objects;
create policy "attachments_insert_all"
  on storage.objects for insert
  with check (bucket_id = 'attachments');

drop policy if exists "attachments_update_all" on storage.objects;
create policy "attachments_update_all"
  on storage.objects for update
  using (bucket_id = 'attachments');

drop policy if exists "attachments_delete_all" on storage.objects;
create policy "attachments_delete_all"
  on storage.objects for delete
  using (bucket_id = 'attachments');

-- =====================================================================
--  (선택) 예시 데이터가 필요하면 아래 주석을 풀고 실행하세요.
--  앱의 데모(localStorage) 모드와 같은 관양중학교 예시가 들어갑니다.
-- =====================================================================
-- insert into public.assessments (grade, subject, title, content, start_date, end_date, teacher)
-- values
--   (1, '국어', '시 낭송 수행평가', '시 한 편을 골라 2분 내외로 낭송하고 감상 한 문단을 제출합니다.',
--    current_date - 2, current_date + 3, '국어과 김선생'),
--   (2, '수학', '수학 탐구 발표 – 생활 속 일차함수', '모둠별 탐구 결과를 5분간 발표합니다.',
--    current_date, current_date + 6, '수학과 최선생'),
--   (3, '과학', '과학 실험 보고서 – 전기 회로', '직렬·병렬 회로 실험 결과를 보고서로 정리합니다.',
--    current_date - 4, current_date + 1, '과학과 박선생');
