-- Reactions to an album you've heard (design.md → Phase 2, "Rating and heart").
-- rating: 1 = not for me, 2 = it was okay, 3 = liked it. hearted is a separate
-- toggle whose meaning is up to the user. Both are optional and only allowed
-- on listened entries. No RLS changes: the existing per-user policies on
-- listening_entries already cover reading and updating these columns.
alter table public.listening_entries
  add column rating smallint check (rating between 1 and 3),
  add column hearted boolean not null default false,
  add constraint rating_only_when_listened check (rating is null or status = 'listened'),
  add constraint heart_only_when_listened check (not hearted or status = 'listened');
