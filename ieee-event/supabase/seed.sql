insert into public.events (id, slug, title, status) values
 ('11111111-1111-4111-8111-111111111111','circuit-quest','Circuit Quest','live');
insert into public.teams (id, event_id, name) values
 ('22222222-2222-4111-8111-222222222201','11111111-1111-4111-8111-111111111111','Team Ohm'),
 ('22222222-2222-4111-8111-222222222202','11111111-1111-4111-8111-111111111111','Team Volt');
insert into public.questions (id, event_id, position, prompt, points) values
 ('33333333-3333-4111-8111-333333333301','11111111-1111-4111-8111-111111111111',1,'What unit measures resistance?',10),
 ('33333333-3333-4111-8111-333333333302','11111111-1111-4111-8111-111111111111',2,'What is 1010 in decimal?',10);
insert into private.answer_keys values
 ('33333333-3333-4111-8111-333333333301','ohm'),
 ('33333333-3333-4111-8111-333333333302','10');
