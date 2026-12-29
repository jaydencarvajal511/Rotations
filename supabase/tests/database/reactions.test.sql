-- Constraints on ratings and hearts. Run with: npx supabase test db
begin;
select plan(6);

insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'c@example.com');
insert into public.albums (id, name, artist) values ('reactions1', 'Heard', 'Artist'), ('reactions2', 'Queued', 'Artist');
insert into public.listening_entries (id, user_id, album_id, status, listened_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'reactions1', 'listened', now()),
  ('aaaaaaaa-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'reactions2', 'want_to_listen', null);

select is(
  (select (rating, hearted)::text from public.listening_entries where album_id = 'reactions1'),
  '(,f)',
  'new entries start unrated and unhearted'
);

select lives_ok(
  $$ update public.listening_entries set rating = 3, hearted = true where album_id = 'reactions1' $$,
  'a listened album can be rated and hearted'
);

select throws_ok(
  $$ update public.listening_entries set rating = 4 where album_id = 'reactions1' $$,
  '23514', null, 'ratings stop at 3'
);

select throws_ok(
  $$ update public.listening_entries set rating = 0 where album_id = 'reactions1' $$,
  '23514', null, 'ratings start at 1'
);

select throws_ok(
  $$ update public.listening_entries set rating = 2 where album_id = 'reactions2' $$,
  '23514', null, 'want-to-listen albums cannot be rated'
);

select throws_ok(
  $$ update public.listening_entries set hearted = true where album_id = 'reactions2' $$,
  '23514', null, 'want-to-listen albums cannot be hearted'
);

select * from finish();
rollback;
