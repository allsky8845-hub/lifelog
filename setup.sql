-- 하루 기록: Supabase 처음 설정
-- Supabase 화면 왼쪽의 SQL Editor에 이 내용을 통째로 붙여 넣고 Run을 누르세요. 한 번만 하면 돼요.

-- 1. 날짜별 기록
create table if not exists public.days (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  month text not null,
  entries jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
create index if not exists days_user_month on public.days (user_id, month);
alter table public.days enable row level security;
drop policy if exists "내 기록만" on public.days;
create policy "내 기록만" on public.days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 2. 자주 쓰는 운동, 음식, 장소, 몸무게
create table if not exists public.prefs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.prefs enable row level security;
drop policy if exists "내 설정만" on public.prefs;
create policy "내 설정만" on public.prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 3. 사진 보관함 (비공개)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;

drop policy if exists "내 사진 보기" on storage.objects;
drop policy if exists "내 사진 올리기" on storage.objects;
drop policy if exists "내 사진 지우기" on storage.objects;
create policy "내 사진 보기" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "내 사진 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "내 사진 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
