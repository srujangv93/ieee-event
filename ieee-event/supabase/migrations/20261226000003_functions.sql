-- 4. JOIN: safe to call many times (idempotent) ----------------------
create function public.join_event(p_event uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.team_members
     set joined_at = coalesce(joined_at, now())
   where event_id = p_event and user_id = (select auth.uid());
  if not found then
    return 'not_registered';
  end if;
  return 'joined';
end;
$$;

-- 5. SUBMIT: every rule is checked inside one transaction ------------
create function public.submit_answer(p_question uuid, p_answer text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user  uuid := (select auth.uid());
  v_q     public.questions%rowtype;
  v_event public.events%rowtype;
  v_team  uuid;
  v_key   text;
  v_new   uuid;
begin
  if v_user is null then return 'not_signed_in'; end if;

  select * into v_q from public.questions where id = p_question;
  if not found then return 'unknown_question'; end if;

  v_team := private.my_team(v_q.event_id);
  if v_team is null then return 'not_registered'; end if;

  -- FOR SHARE: the admin cannot end the event halfway through this check.
  select * into v_event from public.events
   where id = v_q.event_id for share;
  if v_event.status <> 'live'
     or (v_event.ends_at is not null and now() > v_event.ends_at) then
    return 'event_not_live';
  end if;

  if p_answer is null or char_length(trim(p_answer)) not between 1 and 500 then
    return 'invalid_answer';
  end if;

  select answer into v_key from private.answer_keys
   where question_id = p_question;

  insert into public.submissions
    (event_id, question_id, team_id, submitted_by, answer, points_awarded)
  values
    (v_q.event_id, p_question, v_team, v_user, trim(p_answer),
     case when lower(trim(p_answer)) = lower(trim(v_key))
          then v_q.points else 0 end)
  on conflict (question_id, team_id) do nothing
  returning id into v_new;

  return case when v_new is null then 'already_submitted' else 'accepted' end;
end;
$$;

-- 6. LEADERBOARD: totals only, never the answers ---------------------
create function public.leaderboard(p_event uuid)
returns table (team_name text, points bigint, solved bigint)
language sql stable security definer set search_path = '' as $$
  select t.name,
         coalesce(sum(s.points_awarded), 0),
         count(s.id) filter (where s.points_awarded > 0)
  from public.teams t
  left join public.submissions s
         on s.team_id = t.id and s.event_id = t.event_id
  where t.event_id = p_event
  group by t.id, t.name
  order by 2 desc, max(s.created_at) asc nulls last
  limit 50;
$$;

-- Functions are callable by everyone unless we say otherwise.
revoke execute on function public.join_event(uuid)          from public, anon;
revoke execute on function public.submit_answer(uuid, text) from public, anon;
revoke execute on function public.leaderboard(uuid)
  from public, anon, authenticated;
grant execute on function public.join_event(uuid)           to authenticated;
grant execute on function public.submit_answer(uuid, text)  to authenticated;
grant execute on function public.leaderboard(uuid)          to service_role;

-- 7. REALTIME: announce status changes once, to everybody ------------
create function private.announce_event_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(
    jsonb_build_object('status', new.status, 'ends_at', new.ends_at),
    'status',                       -- event name
    'event:' || new.id::text,       -- topic
    true                            -- private channel
  );
  return new;
end;
$$;

create trigger events_announce_status
after update of status, ends_at on public.events
for each row execute function private.announce_event_status();

-- Who may listen to topic "event:<id>"? Registered members and admins.
create policy "members listen to their event" on realtime.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.team_members m
      where m.user_id = (select auth.uid())
        and 'event:' || m.event_id::text = (select realtime.topic())
    )
    or (select private.is_admin())
  );
