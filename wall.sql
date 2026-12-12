-- 하루 기록: 바탕화면 달력을 로그인 없이 보기 위한 설정
-- Supabase 화면 왼쪽의 SQL Editor에 이 내용을 통째로 붙여 넣고 Run을 누르세요. 한 번만 하면 돼요.
-- 바탕화면 주소에 들어가는 나만의 열쇠로 내 기록을 읽고, 바탕화면 색과 꾸미기만 바꿀 수 있어요.

create table if not exists public.wall_keys (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  key text not null unique check (length(key) >= 32),
  created_at timestamptz not null default now()
);
alter table public.wall_keys enable row level security;
drop policy if exists "내 열쇠만" on public.wall_keys;
create policy "내 열쇠만" on public.wall_keys for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.wall_read(k text, m text)
returns json
language plpgsql stable security definer set search_path = public
as $$
declare u uuid;
begin
  select user_id into u from public.wall_keys where key = k and length(k) >= 32;
  if u is null then return null; end if;
  return json_build_object(
    'days', coalesce((select json_agg(json_build_object('date', d.date, 'entries', d.entries))
                      from public.days d where d.user_id = u and d.month = m), '[]'::json),
    'prefs', (select p.data from public.prefs p where p.user_id = u)
  );
end $$;

create or replace function public.wall_put(k text, dayc jsonb, wall jsonb)
returns void
language plpgsql security definer set search_path = public
as $$
declare u uuid;
begin
  select user_id into u from public.wall_keys where key = k and length(k) >= 32;
  if u is null then raise exception 'bad key'; end if;
  update public.prefs
     set data = coalesce(data, '{}'::jsonb)
                || jsonb_build_object('dayc', coalesce(dayc, '{}'::jsonb), 'wall', coalesce(wall, '{}'::jsonb)),
         updated_at = now()
   where user_id = u;
end $$;

revoke all on function public.wall_read(text, text) from public;
revoke all on function public.wall_put(text, jsonb, jsonb) from public;
grant execute on function public.wall_read(text, text) to anon, authenticated;
grant execute on function public.wall_put(text, jsonb, jsonb) to anon, authenticated;
