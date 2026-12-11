create table if not exists public.roadmap_progress (
    user_id uuid not null references auth.users(id) on delete cascade,
    target_career text not null,
    skill_key text not null,
    status text not null check (
        status in ('not_started', 'in_progress', 'done')
    ),
    primary key (user_id, target_career, skill_key)
);

alter table public.roadmap_progress enable row level security;

revoke all on public.roadmap_progress from anon;

grant select, insert, update, delete
on public.roadmap_progress to authenticated;

drop policy if exists own_roadmap_progress
on public.roadmap_progress;

create policy own_roadmap_progress
on public.roadmap_progress
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);