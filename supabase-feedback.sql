create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  lesson text not null,
  question text not null,
  rating text not null check (rating in ('easy', 'medium', 'hard')),
  lang text not null default 'ru' check (lang in ('ru', 'kk')),
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.feedback enable row level security;

drop policy if exists "Anyone can submit feedback" on public.feedback;
create policy "Anyone can submit feedback"
on public.feedback
for insert
to anon, authenticated
with check (true);

create or replace function public.feedback_summary()
returns table (total bigint, easy bigint, medium bigint, hard bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*)::bigint as total,
    count(*) filter (where f.rating = 'easy')::bigint as easy,
    count(*) filter (where f.rating = 'medium')::bigint as medium,
    count(*) filter (where f.rating = 'hard')::bigint as hard
  from public.feedback as f;
$$;

revoke all on function public.feedback_summary() from public;
grant execute on function public.feedback_summary() to anon, authenticated;
