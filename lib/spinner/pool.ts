import { RATING_LABELS, RATINGS } from "@/lib/lists/reactions";
import type { AlbumSummary } from "@/lib/schemas/album";
import type { EntryStatus, Rating } from "@/lib/schemas/entry";

export type SpinnableEntry = {
  id: string;
  status: EntryStatus;
  rating: Rating | null;
  hearted: boolean;
  album: Pick<AlbumSummary, "artist" | "releaseDate" | "genre">;
};

/** An album's genre, with null meaning the catalog didn't give one. */
export type GenreKey = string | null;

export type YearRange = readonly [from: number, to: number];

/**
 * What the user has narrowed the pool to. Exclusions rather than selections,
 * because everything starts selected and an album added later should be
 * in the pool by default.
 */
export type SpinFilters = {
  lists: Record<EntryStatus, boolean>;
  excludedGenres: ReadonlySet<GenreKey>;
  excludedArtists: ReadonlySet<string>;
  /** Null means every year, including albums without one. */
  years: YearRange | null;
  /** Ratings to leave out, null meaning unrated. Only applies to Listened albums. */
  excludedRatings: ReadonlySet<Rating | null>;
  /** Only hearted albums, which also means only Listened ones. */
  heartedOnly: boolean;
};

export const ALL_SELECTED: SpinFilters = {
  lists: { want_to_listen: true, listened: true },
  excludedGenres: new Set(),
  excludedArtists: new Set(),
  years: null,
  excludedRatings: new Set(),
  heartedOnly: false,
};

export type Option<K> = { key: K; label: string; count: number };

export type SpinOptions = {
  genres: Option<GenreKey>[];
  /** Best first, then Unrated; counts are of Listened albums. Empty if nothing's been listened to. */
  ratings: Option<Rating | null>[];
  heartedCount: number;
  artists: Option<string>[];
  /** Oldest and newest release year across the entries, or null if none have one. */
  yearBounds: YearRange | null;
};

export const UNKNOWN_GENRE_LABEL = "Unknown";
export const UNRATED_LABEL = "Unrated";

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

export function releaseYear(entry: SpinnableEntry): number | null {
  return entry.album.releaseDate ? Number(entry.album.releaseDate.slice(0, 4)) : null;
}

function countBy<K>(keys: K[]): Map<K, number> {
  const counts = new Map<K, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
}

/** Filter choices come from the user's own albums: genres A→Z with Unknown last, artists A→Z. */
export function spinOptions(entries: SpinnableEntry[]): SpinOptions {
  const genres = [...countBy(entries.map((e) => e.album.genre))]
    .map(([key, count]) => ({ key, label: key ?? UNKNOWN_GENRE_LABEL, count }))
    .sort((a, b) => Number(a.key === null) - Number(b.key === null) || collator.compare(a.label, b.label));

  const artists = [...countBy(entries.map((e) => e.album.artist))]
    .map(([key, count]) => ({ key, label: key, count }))
    .sort((a, b) => collator.compare(a.label, b.label));

  const years = entries.map(releaseYear).filter((y): y is number => y !== null);
  const yearBounds: YearRange | null = years.length > 0 ? [Math.min(...years), Math.max(...years)] : null;

  const listened = entries.filter((e) => e.status === "listened");
  const ratingCounts = countBy(listened.map((e) => e.rating));
  const ratings =
    listened.length > 0
      ? [...[...RATINGS].reverse(), null].map((key) => ({
          key,
          label: key ? RATING_LABELS[key] : UNRATED_LABEL,
          count: ratingCounts.get(key) ?? 0,
        }))
      : [];
  const heartedCount = listened.filter((e) => e.hearted).length;

  return { genres, ratings, heartedCount, artists, yearBounds };
}

/** Whether the year filter actually narrows anything, given the full range. */
export function narrowsYears(years: YearRange | null, bounds: YearRange | null): years is YearRange {
  return years !== null && bounds !== null && (years[0] > bounds[0] || years[1] < bounds[1]);
}

export function filterPool<T extends SpinnableEntry>(
  entries: T[],
  filters: SpinFilters,
  yearBounds: YearRange | null,
): T[] {
  const years = narrowsYears(filters.years, yearBounds) ? filters.years : null;
  return entries.filter((entry) => {
    if (!filters.lists[entry.status]) return false;
    if (filters.excludedGenres.has(entry.album.genre)) return false;
    if (filters.excludedArtists.has(entry.album.artist)) return false;
    if (filters.heartedOnly && !entry.hearted) return false;
    if (entry.status === "listened" && filters.excludedRatings.has(entry.rating)) return false;
    if (years) {
      const year = releaseYear(entry);
      if (year === null || year < years[0] || year > years[1]) return false;
    }
    return true;
  });
}

/**
 * A random entry from the pool, avoiding the previous pick when there's
 * anything else to choose. `random` returns a number in [0, 1), like Math.random.
 */
export function pickRandom<T extends { id: string }>(
  pool: T[],
  previousId: string | null,
  random: () => number = Math.random,
): T | null {
  const candidates = pool.length > 1 ? pool.filter((e) => e.id !== previousId) : pool;
  if (candidates.length === 0) return null;
  return candidates[Math.floor(random() * candidates.length)] ?? null;
}
