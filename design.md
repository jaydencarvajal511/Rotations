# Design Doc: Rotations

## Background

Rotations v1 (live at album-organizer-8305f.web.app) was an album tracker built with vanilla HTML/CSS/JS, Firebase, and the Spotify Search API. The project has two aims: modernize the stack, and practice agentic/AI-assisted development workflows (Claude Code, CLAUDE.md-driven development, subagents, hooks, etc.).

Work happens in phases. **Phase 1** rebuilt v1 on the new stack and is done. **Phase 2**, the current one, adds new features.

This doc is the source of truth for **why** decisions were made. CLAUDE.md is the source of truth for **how** to work in the repo day to day.

## What Rotations is

Rotations is a personal music-listening tracker. A signed-in user maintains two lists of albums:

- **Want to Listen** — albums they've found and want to get to
- **Listened** — albums they've actually heard

**Core flows:**

1. **Find an album.** User searches a music catalog (Deezer's, for now) by album or artist name from a search bar. Results show cover art, album name, artist, and release year.
2. **Add it to a list.** From a search result, the user adds the album to "Want to Listen," or straight to "Listened" for albums they've already heard. (`listened_at` is set to the time it was added.)
3. **Move it once heard.** From the "Want to Listen" list, the user moves an album to "Listened." This is the core state transition the whole data model is built around.
4. **Browse and sort.** Both lists support sorting (date added, title, artist, release date, genre) and a search/filter box to find an album already in one of the lists.

**Important framing: this is Goodreads for music, not Spotify-for-tracking.** Deezer's public API is used purely as a catalog/metadata source — searching for an album and pulling its title, artist, cover art, release date, and genre. Nothing about this app reads or imports a user's actual listening history, playlists, or account data from any streaming service, and there's no streaming-service login/OAuth anywhere in this app. The user is always the one manually deciding an album counts as "listened," exactly like a Goodreads user manually marking a book as read — the catalog API is just a convenient way to look up metadata, not a data pipeline into the app.

This also means **the user-facing experience shouldn't feel Deezer-exclusive**, even though Deezer's catalog is the data source under the hood. There's no Deezer login, no "connect your account," and nothing in the UI implies you need a Deezer (or any streaming) account to get full use of the app — the user experience is streaming-service agnostic, and someone with no streaming subscription at all should be able to use every feature. Using Deezer's own album ID as the primary key in the `albums` table is fine — that's an implementation detail invisible to the user, not a UX decision.

**Ethos: casual and fast.** Logging an album should take seconds. Rotations is deliberately less formal than Rate Your Music or Letterboxd: no 10-point scales, no written reviews. When a feature has to choose between depth and ease of input, it chooses ease of input. Every new feature is checked against this.

**Who it's for:** the author and a few friends, each with their own account. Every user's lists are private to them; there's no browsing other users' collections. This is a passion project, not a product: there's no launch, no monetization (Deezer's terms forbid it anyway — see Catalog source decision). It's still built to scale — per-user RLS, a normalized schema, validated boundaries — because that's good design, not because growth is planned.

## Goals

- Add features that make tracking and choosing what to listen to easier, in line with the ethos above
- Keep the app feeling great on a phone browser (not a native app — see Non-goals)
- Keep using the project to practice modern AI-assisted coding workflows end to end

## Non-goals

- **No native mobile app / app store presence.** The target is "feels great in a mobile browser," achieved via a PWA, not React Native or Capacitor. If a real native app becomes a goal later, the plan is to extract shared logic (`/lib`) into a package a React Native/Expo app could import.
- **No written reviews or fine-grained scores.** Reactions are a three-point rating, a heart, and picked adjectives (see Phase 2). This is a product decision, not a "not yet."
- **No monetization.** Required by Deezer's non-commercial terms, and not a goal anyway.
- No real-time multi-user collaboration (e.g., shared lists).
- No social graph (followers, feeds) for now. Friends using the app don't see each other's lists. Revisit only if a feature clearly wants to be shared.

## Phase 1 — v1 parity rewrite (done)

Rebuilt v1's functionality on the new stack: Deezer catalog search, add to Want to Listen, move to Listened, sort/filter both lists, PWA install support, and a mobile-first layout pass. The UI followed v1's layout, information hierarchy and interaction patterns (`listened.jpg` and `wantToListen.jpg` in the repo), with polish from the new stack and v1's color palette restored. Adding straight to Listened from search was added near the end of the phase.

## Phase 2 — new features (current)

### UI direction

Keep the current design. New UI is added only where a feature needs it, and reuses existing patterns (the dialog, the button-grid sort menu, the row/card layout, the bottom nav) before inventing new ones. Suggestions to change existing UI are welcome when a feature motivates them, not for their own sake.

### Features

Status is one of **Done**, **Planned** (agreed, details may still move), or **Exploring** (not yet agreed).

#### 1. Sort by genre — Done

Each album stores Deezer's primary (first-listed) genre, fetched when the album is saved. The Genre sort groups albums A→Z by genre, then by artist and title within a genre, with unknown genres last. Rows show the genre while sorted by it; the album popup shows "Artist • Year • Genre". Albums saved before the column existed are filled in by `scripts/backfill-genres.mjs`. Deezer genres are coarse (around 20 top-level ones like "Pop", "Rap/Hip Hop", "Alternative"), which suits casual grouping.

#### 2. Album spinner — Done

For when you can't decide what to listen to: a page that picks a random album from your catalog.

- **Its own page, with its own tab.** The bottom nav becomes Listened, Want to Listen, Spin, Search. Spin takes Sign out's slot, since it gets used far more; Sign out moves to a small icon in the Search page header.
- **Starts from everything.** Every filter starts fully selected, so the first spin draws from all your albums in both lists. You narrow the pool by unselecting.
- **Filters:**
  - **Lists:** Want to Listen and Listened checkboxes, both on by default.
  - **Genres:** a checkbox for each genre in your albums, plus "Unknown" for albums the catalog gave no genre.
  - **Release year:** a range slider spanning your oldest to newest album.
  - **Artists:** a checkbox per artist, with a search box and select all / none, since this list can run long.
  - **Rating:** a checkbox per face plus "Unrated", and "Only hearted albums". These apply to Listened albums only; Want to Listen albums pass through. Shown only when you have Listened albums.
  - **Adjectives:** added once adjectives exist.
- The result shows the cover large, with "Spin again" and the album's usual actions (e.g. Mark as listened).
- Purely client-side over the user's entries — no schema changes. Avoid landing on the same album twice in a row when the pool has more than one.
- If the filters leave nothing in the pool, say so instead of spinning.

**Layout (decided):** the result sits at the top of the page. Below it, each filter is a collapsible row showing its current setting ("Genres · All (8)", "Years · 1976–2020") that expands in place. A Spin button showing the pool size ("Spin · 42 albums") stays pinned above the bottom nav. This was chosen over filter chips with a bottom sheet (a new UI pattern), a filters-first page (the Spin button gets buried), and a single Filters button like the sort funnel (it hides the filter state), because it shows the filters and the result together using patterns the app already has.

Release years are effectively always present: Deezer's album endpoint returned a full date for every album sampled (250 of 250, including bootlegs, demos and old reissues). `release_date` is nullable only as a guard, so the slider has no "unknown year" option; an album without a year stays in the pool unless the slider is narrowed.

#### 3. Rating and heart — Done

Two independent, optional reactions for Listened albums:

- **Rating:** three faces instead of numbers or stars: Frown "Not for me", Meh "It was okay", Smile "Liked it". A "How was it?" step offers it in one tap right after an album is marked as listened (from the popup, the spinner, or Search's "Add to Listened"); "Skip" leaves it unrated. It can be changed or cleared later from the album popup (tap the selected face again to clear). Listened rows show the face, and the Listened list can sort by rating (best first, hearted first within a rating, unrated last).
- **Heart:** a toggle that can be added on top of any rating. What it means is up to each user (all-time favorite, comfort album, one to revisit). It also covers what a separate favorites feature would have done. It lives on the Listened rows themselves (right edge on phones, bottom-right corner of the card layout), not next to the faces, so it doesn't read as a fourth rating option.

Both are Listened-only: you can't rate or heart an album you haven't heard.

#### 4. Adjectives — Planned

Instead of written reviews, the user tags an album with a few adjectives from a fixed list (e.g. "disappointing", "upbeat", "freaky", "exhilarating"). A fixed list keeps input to taps and makes adjectives usable as a spinner filter and, later, for stats. Optional, Listened albums only, a small maximum per album (around 3).

Open questions: the starting list, whether it's grouped (mood / energy / verdict), and whether users can ever add their own.

### Proposed order

1. Sort by genre (done)
2. Spinner (done)
3. Rating and heart (done)
4. Adjectives, then add them as a spinner filter

## Target architecture

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router), TypeScript | Server components, file routing, easy Vercel deploy, strong Claude Code fluency |
| Styling | Tailwind CSS + shadcn/ui | Fast to build, consistent design system, avoids hand-rolled CSS |
| Backend/DB | Supabase (Postgres + Auth + RLS) | Chosen over staying on Firebase specifically for the SQL/relational-modeling and RLS experience — more transferable to general backend roles than Firestore's NoSQL model |
| External API | Deezer API (catalog search only) | Used only to look up album metadata (title, artist, cover, release date, genre) — no API key, no user auth, no personal listening data. This is a backend implementation detail; the user-facing experience stays streaming-service agnostic. Replaced Spotify's Web API, then the iTunes Search API — see "Catalog source decision" below |
| Validation | Zod | All external data (catalog responses, form input) validated at the boundary |
| Testing | Vitest + React Testing Library, Playwright | Unit/component + e2e coverage on the core flows |
| PWA | Serwist | Installable, offline app shell, good mobile feel without native app complexity. Used in place of the originally planned `next-pwa` |
| Hosting | Vercel | Native Next.js support, trivial preview deployments |

## Data model

### Current

```sql
-- profiles: one row per authenticated user, mirrors auth.users
profiles (
  id uuid primary key references auth.users(id),
  display_name text,
  created_at timestamptz default now()
)

-- albums: cached catalog album metadata so we're not re-fetching on every render
albums (
  id text primary key,          -- Deezer album id; using their ID directly is an implementation
                                 -- detail and doesn't imply anything to the user
  name text not null,
  artist text not null,
  cover_url text,
  release_date date,
  genre text,                    -- Deezer's first-listed genre; null if unknown (phase 2)
  fetched_at timestamptz default now()
)

-- listening_entries: the actual user-album relationship
listening_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) not null,
  album_id text references albums(id) not null,
  status text not null check (status in ('want_to_listen', 'listened')),
  added_at timestamptz default now(),
  listened_at timestamptz,
  rating smallint check (rating between 1 and 3),   -- phase 2; Listened only
  hearted boolean not null default false,           -- phase 2; Listened only, independent of rating
  unique (user_id, album_id),
  check (rating is null or status = 'listened'),
  check (not hearted or status = 'listened')
)
```

RLS policy shape: users can only select/insert/update/delete `listening_entries` rows where `user_id = auth.uid()`. `albums` is readable by anyone (it's just cached public metadata), writable only via server-side upsert when an album is saved.

Rating and heart live on the entry, so the existing `listening_entries` RLS already covers them.

### Proposed for phase 2 (not built)

```sql
-- Adjectives: a fixed vocabulary plus a join table, so labels can be renamed
-- without rewriting entries, and stats can count by adjective
descriptors (
  id smallint primary key,
  label text not null unique       -- seeded by migration; read-only to users
)
entry_descriptors (
  entry_id uuid references listening_entries(id) on delete cascade,
  descriptor_id smallint references descriptors(id),
  primary key (entry_id, descriptor_id)
)
```

`descriptors` and `entry_descriptors` do (descriptors readable by authenticated users; entry_descriptors scoped through the owning entry's `user_id`). Per CLAUDE.md, those policies get explicit sign-off before they're written.

## Deploying schema changes

Pushing to `main` deploys to production through GitHub Actions, but migrations are applied to the hosted Supabase project by hand. So any change that adds a migration should have that migration applied to the hosted project **before** it is merged to `main`; otherwise the new code queries columns that don't exist yet. Migrations are additive where possible (new nullable columns, new tables), so applying them early doesn't break the code currently deployed. This stays manual for now; automate it if it ever bites.

## Catalog source decision

v1 used Spotify's Web API (client-credentials flow). In February 2026 Spotify began requiring the owner of any development-mode app to hold an active Premium subscription (effective March 9, 2026 for existing apps), capped search at 10 results per request, and removed batch album lookups. Rather than tie the app to a paid subscription, the rewrite first moved to Apple's iTunes Search API, then to **Deezer's public API**. Before switching, the same queries were run against iTunes, MusicBrainz, and Deezer:

| | iTunes | MusicBrainz | Deezer |
|---|---|---|---|
| Title search ("folklore", "igor", "back to black") | 2 of 3 found near the top | 0 of 3 without extra filters — no popularity ranking | 3 of 3 ranked first |
| Artist-name search ("radiohead") | not tested | not tested | the artist's albums, ranked |
| Covers | fast | Cover Art Archive: ~1.5–1.9s each, slow failures | fast, consistent up to 1000px |
| Rate limit | ~20 req/min | 1 req/s per IP (503 when exceeded) | not documented; ~50 req/5s is commonly cited |
| Terms | art only "proximate to a store badge" | open metadata; art rights unstated | **non-commercial use only** |

Deezer was chosen for search quality. Consequences:

- No API key or secret, so there's nothing to leak or rotate.
- **Non-commercial only.** Deezer's terms limit use "strictly … for a non-commercial purpose." Monetizing Rotations (ads, paid tier) would mean switching catalogs again; iTunes permits commercial use.
- Deezer returns errors as HTTP 200 with an `error` body (e.g. code 4 = quota, 800 = not found), so the client checks the body, not just the status.
- Search results omit release dates and genres; the search detail view fetches the album endpoint for the year, and saving always re-fetches full details (including genre) server-side.
- Responses are cached for a day. The UI credits "Album data from Deezer" and links albums to deezer.com; Deezer's trademark guidelines govern any logo use.
- Callers import the catalog from `lib/catalog`, never from a provider module, so a future switch changes only that re-export.
- The `albums` table was still empty at both switches, so no data migration was needed; `albums.id` is `text` and now holds the Deezer album id. (The initial migration's SQL comment still says "Spotify album ID" — applied migrations aren't edited.)

## Migration from v1

This is a rewrite, not an in-place migration — no automated Firebase → Supabase data migration is planned initially, since v1 has effectively no production user base beyond the author. If that changes, a one-off script reading the Firestore export and upserting into `listening_entries`/`albums` would be the approach.

## Future feature ideas (not planned)

Parked so they don't get lost. Each gets checked against the casual-and-fast ethos before it moves into a phase:
- Stats dashboard: albums per month, top artists/genres/adjectives, current streak
- "Year in rotation" recap page
- Recommendations based on listened albums
- Supporting additional catalog sources beyond Deezer (e.g. MusicBrainz, Discogs), or manual album entry for anything not in a catalog — would mean revisiting the `albums` schema to support more than one source
- Sharing with friends (hearted albums, recaps) — would need new RLS and a decision on what's public

## Open questions

- Rating: which faces and labels
- Adjectives: the starting list; grouped or flat; user-added ones ever
