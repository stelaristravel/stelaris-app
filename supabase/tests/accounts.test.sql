-- Who can see and change what. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

-- Two travelers: one by email, one the way Google sends them.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.com',
   '{"first_name":"Ana","last_name":"Ruiz","terms_version":"2026-12","plan":"premium","role":"admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'leo@example.com', '{"full_name":"Leo Diaz Mora"}');

select is((select first_name || '|' || last_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Ana|Ruiz', 'email sign-up fills the name');
select is((select first_name || '|' || last_name from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  'Leo|Diaz Mora', 'Google sign-up splits the full name');
select is((select plan || '|' || role from public.memberships where user_id = '00000000-0000-0000-0000-00000000000a'),
  'free|traveler', 'plan and role from the browser are ignored');
select is((select count(*)::int from public.consents where user_id = '00000000-0000-0000-0000-00000000000a'), 2,
  'accepting at sign-up records terms and privacy');
select is((select count(*)::int from public.consents where user_id = '00000000-0000-0000-0000-00000000000b'), 0,
  'no consent is invented');
insert into public.companions (user_id, name, relation) values ('00000000-0000-0000-0000-00000000000b', 'Mia', 'child');

-- Every table in public must have RLS, including the ones added later.
select is_empty(
  $$select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity$$,
  'every public table has RLS enabled');

-- Signed out: nothing.
set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'signed out: no profiles');
select throws_ok('select * from public.companions', '42501', null, 'signed out: no companions');
select throws_ok('select * from public.memberships', '42501', null, 'signed out: no memberships');
select throws_ok('select * from public.consents', '42501', null, 'signed out: no consents');

-- Signed in as Ana.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select results_eq('select first_name from public.profiles', array['Ana'], 'sees only her profile');
select is_empty('select * from public.companions', 'does not see other people''s companions');
select results_eq('select count(*)::int from public.memberships', array[1], 'sees only her membership');

select lives_ok($$update public.profiles set home_airports = '{MIA,FLL}', interests = '{food,art}', travel_style = 'family', pace = 'balanced', onboarding_completed_at = now()$$,
  'saves her onboarding answers');
select is_empty($$update public.profiles set first_name = 'x' where id = '00000000-0000-0000-0000-00000000000b' returning id$$,
  'cannot edit another profile');
select throws_ok($$update public.profiles set home_airports = '{MIA,miami}'$$, '23514', null, 'rejects an invalid airport code');
select throws_ok($$update public.profiles set home_airports = '{MIA,NULL}'$$, '23514', null, 'rejects an empty airport');
select throws_ok($$update public.profiles set home_airports = '{MIA,FLL,PBI,RSW,TPA,MCO}'$$, '23514', null, 'keeps up to five airports');

select lives_ok($$insert into public.companions (name, relation) values ('Sam', 'partner')$$, 'adds a companion');
select throws_ok($$insert into public.companions (user_id, name, relation) values ('00000000-0000-0000-0000-00000000000b', 'x', 'friend')$$,
  '42501', null, 'cannot add a companion to someone else');
select lives_ok($$insert into public.companions (name, relation, age) values ('Eva', 'friend', 9)$$, 'adds a friend who is under 18');
select results_eq($$select age_on from public.companions where name = 'Eva'$$, 'select current_date', 'an age is kept with its date');
select throws_ok($$insert into public.companions (name, relation, age) values ('x', 'child', 18)$$, '23514', null, 'only ages under 18 are kept');
select throws_ok($$update public.companions set age_on = '2020-01-01'$$, '42501', null, 'cannot change the date of an age');
select lives_ok($$update public.companions set age = null where name = 'Eva'$$, 'marks a companion as an adult');
select is((select age_on from public.companions where name = 'Eva'), null, 'an adult keeps no age');
select is_empty($$delete from public.companions where name = 'Mia' returning id$$, 'cannot remove someone else''s companion');

select throws_ok($$update public.memberships set plan = 'premium'$$, '42501', null, 'cannot change her plan');
select throws_ok($$update public.memberships set role = 'admin'$$, '42501', null, 'cannot make herself admin');

select lives_ok($$insert into public.consents (document, version) values ('terms', '2027-01')$$, 'accepts new terms');
select throws_ok($$insert into public.consents (document, version, accepted_at) values ('terms', '2027-02', '2020-01-01')$$,
  '42501', null, 'cannot backdate a consent');
select throws_ok('delete from public.consents', '42501', null, 'cannot delete a consent');

select * from finish();
rollback;
