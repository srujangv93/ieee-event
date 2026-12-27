-- Service-role-only helpers for managing private.answer_keys from the
-- organiser dashboard (/admin) without exposing the private schema in PostgREST.

create or replace function public.admin_get_answer_keys(p_event uuid)
returns table (question_id uuid, answer text)
language sql stable security definer set search_path = '' as $$
  select k.question_id, k.answer
  from private.answer_keys k
  join public.questions q on q.id = k.question_id
  where q.event_id = p_event;
$$;

create or replace function public.admin_set_answer_key(p_question uuid, p_answer text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.answer_keys (question_id, answer)
  values (p_question, trim(p_answer))
  on conflict (question_id)
  do update set answer = excluded.answer;
end;
$$;

revoke execute on function public.admin_get_answer_keys(uuid)
  from public, anon, authenticated;
revoke execute on function public.admin_set_answer_key(uuid, text)
  from public, anon, authenticated;
grant execute on function public.admin_get_answer_keys(uuid) to service_role;
grant execute on function public.admin_set_answer_key(uuid, text) to service_role;
