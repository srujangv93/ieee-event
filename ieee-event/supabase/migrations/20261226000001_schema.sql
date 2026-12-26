-- 1. TABLES ---------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  role       text not null default 'participant'
             check (role in ('participant', 'admin'))
);

create table public.events (
  id        uuid primary key default gen_random_uuid(),
  slug      text not null unique,
  title     text not null,
  status    text not null default 'draft'
            check (status in ('draft', 'live', 'paused', 'ended')),
  ends_at   timestamptz
);

create table public.teams (
  id        uuid primary key default gen_random_uuid(),
  event_id  uuid not null references public.events (id) on delete cascade,
  name      text not null,
  unique (event_id, name),
  unique (id, event_id)
);

create table public.team_members (
  event_id  uuid not null,
  team_id   uuid not null,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz,                       -- null = registered, not yet here
  primary key (event_id, user_id),             -- one team per person per event
  foreign key (team_id, event_id)
    references public.teams (id, event_id) on delete cascade
);
create index team_members_team_idx on public.team_members (team_id);
create index team_members_user_idx on public.team_members (user_id);

create table public.questions (
  id        uuid primary key default gen_random_uuid(),
  event_id  uuid not null references public.events (id) on delete cascade,
  position  int  not null,
  prompt    text not null,
  points    int  not null default 10,
  unique (event_id, position)
);

create table public.submissions (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references public.events (id) on delete cascade,
  question_id    uuid not null references public.questions (id) on delete cascade,
  team_id        uuid not null references public.teams (id) on delete cascade,
  submitted_by   uuid not null references public.profiles (id),
  answer         text not null check (char_length(answer) <= 500),
  points_awarded int  not null,
  created_at     timestamptz not null default now(),
  unique (question_id, team_id)                -- the duplicate blocker
);
create index submissions_event_team_idx
  on public.submissions (event_id, team_id);

-- Correct answers live in a schema the public API cannot reach.
create schema if not exists private;
create table private.answer_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  answer      text not null
);
