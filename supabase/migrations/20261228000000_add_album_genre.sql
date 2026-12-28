-- Primary genre from the catalog (Deezer's first listed genre), used to sort
-- lists by genre. Nullable: the catalog doesn't always report one, and albums
-- cached before this column existed are filled in by scripts/backfill-genres.mjs.
alter table public.albums add column genre text;
