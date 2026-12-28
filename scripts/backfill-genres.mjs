// One-off: fills albums.genre for albums cached before the genre column existed.
// New saves get a genre automatically; this only catches up older rows.
//
//   node --env-file=.env.local scripts/backfill-genres.mjs           # dry run
//   node --env-file=.env.local scripts/backfill-genres.mjs --write   # update rows
//
// Uses NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the env file,
// so it targets whichever project that file points at.
import { createClient } from "@supabase/supabase-js";

const write = process.argv.includes("--write");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. --env-file=.env.local).");
  process.exit(1);
}

// Stay well under Deezer's ~50 requests / 5s
const DELAY_MS = 200;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const NOT_FOUND = Symbol("not found");

/**
 * Same rule as toGenre in lib/schemas/deezer.ts: the first listed genre, or
 * null. NOT_FOUND if Deezer no longer has the album (code 800).
 */
async function fetchGenre(albumId) {
  const res = await fetch(`https://api.deezer.com/album/${encodeURIComponent(albumId)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json?.error?.code === 800) return NOT_FOUND;
  if (json?.error) throw new Error(`Deezer error ${json.error.code}: ${json.error.message}`);
  const name = json?.genres?.data?.[0]?.name;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data: albums, error } = await supabase.from("albums").select("id, name, artist").is("genre", null);
if (error) {
  console.error(`Couldn't read albums: ${error.message}`);
  process.exit(1);
}

console.log(`${albums.length} album(s) without a genre on ${new URL(url).host}${write ? "" : " (dry run)"}`);

let updated = 0;
let failed = 0;
for (const album of albums) {
  const label = `${album.artist} — ${album.name}`;
  try {
    const genre = await fetchGenre(album.id);
    if (genre === NOT_FOUND) {
      console.log(`  not in the catalog: ${label}`);
    } else if (!genre) {
      console.log(`  no genre listed: ${label}`);
    } else if (write) {
      const { error: updateError } = await supabase.from("albums").update({ genre }).eq("id", album.id);
      if (updateError) throw updateError;
      console.log(`  ${genre}: ${label}`);
      updated++;
    } else {
      console.log(`  would set ${genre}: ${label}`);
    }
  } catch (err) {
    console.error(`  failed: ${label} (${err instanceof Error ? err.message : err})`);
    failed++;
  }
  await sleep(DELAY_MS);
}

console.log(write ? `Updated ${updated}, failed ${failed}.` : `Dry run done, ${failed} failed. Re-run with --write to save.`);
process.exit(failed > 0 ? 1 : 0);
