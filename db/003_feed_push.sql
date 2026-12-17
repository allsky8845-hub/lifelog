-- 003: 구글 캘린더 구독 주소와, 앱을 닫아도 오는 휴대폰 알림
-- Supabase 대시보드 → SQL Editor에 통째로 붙여 넣고 Run을 한 번 눌러 주세요. 여러 번 실행해도 괜찮아요.
-- 비밀값은 없어요. 알림용 열쇠는 서버 함수(nanal)가 처음 불릴 때 스스로 만들어 push_config에 넣어요.

-- 1) 달력 구독 열쇠: 이 열쇠가 들어간 주소로만 내 할 일·일정이 달력 파일로 나가요.
create table if not exists public.feed_keys (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  key text not null unique check (length(key) >= 32),
  created_at timestamptz not null default now()
);
alter table public.feed_keys enable row level security;
drop policy if exists "내 열쇠만" on public.feed_keys;
create policy "내 열쇠만" on public.feed_keys for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 2) 알림을 받을 기기들(브라우저가 준 푸시 주소)
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "내 기기만" on public.push_subs;
create policy "내 기기만" on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 3) 서버 함수만 쓰는 표(정책이 없어서 앱에서는 못 읽어요)
create table if not exists public.push_sent (   -- 같은 알람을 두 번 보내지 않게
  key text primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create table if not exists public.push_queue (  -- 기기가 알림을 받으면 가져갈 내용
  id bigserial primary key,
  endpoint text not null,
  title text not null,
  body text not null default '',
  tag text not null default '',
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists push_queue_endpoint on public.push_queue (endpoint, seen);
create table if not exists public.push_config (
  id int primary key check (id = 1),
  jwk jsonb not null,
  pub text not null
);
alter table public.push_sent enable row level security;
alter table public.push_queue enable row level security;
alter table public.push_config enable row level security;

-- 4) 1분마다 서버 함수를 불러 때가 된 알람을 보내요
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
select cron.unschedule(jobid) from cron.job where jobname = 'nanal-alarms';
select cron.schedule('nanal-alarms', '* * * * *',
  $$ select net.http_get(url := 'https://ruqkesxkirhtwzoyzbbf.supabase.co/functions/v1/nanal?tick=1', timeout_milliseconds := 5000) $$);
