import { z } from "zod";

import type { AlbumSummary } from "@/lib/schemas/album";
import type { EntryStatus, Rating } from "@/lib/schemas/entry";

/** v1's sort options plus genre and (Listened only) rating. */
export const SORT_KEYS = ["added", "title", "artist", "release", "genre", "rating"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = "asc" | "desc";

export const SORT_LABELS: Record<SortKey, string> = {
  added: "Order Made",
  title: "Title",
  artist: "Artist",
  release: "Release Date",
  genre: "Genre",
  rating: "Rating",
};

/** Dates default to newest first, text to A→Z. */
export const DEFAULT_DIR: Record<SortKey, SortDir> = {
  added: "desc",
  title: "asc",
  artist: "asc",
  release: "desc",
  genre: "asc",
  // Best first
  rating: "desc",
};

/** Want to Listen albums can't be rated, so only Listened offers the rating sort. */
export function sortKeysFor(status: EntryStatus): readonly SortKey[] {
  return status === "listened" ? SORT_KEYS : SORT_KEYS.filter((key) => key !== "rating");
}

export type SortableEntry = {
  id: string;
  addedAt: string;
  listenedAt: string | null;
  rating?: Rating | null;
  hearted?: boolean;
  album: Pick<AlbumSummary, "name" | "artist" | "releaseDate" | "genre">;
};

export const listParamsSchema = z.object({
  sort: z.enum(SORT_KEYS).catch("added"),
  dir: z.enum(["asc", "desc"]).optional().catch(undefined),
  q: z.string().max(100).catch("").default(""),
});

export type ListParams = { sort: SortKey; dir: SortDir; q: string };

/** Parses untrusted URL params; anything invalid (or not offered for this list) falls back to defaults. */
export function parseListParams(
  params: Record<string, string | string[] | undefined>,
  status: EntryStatus,
): ListParams {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const parsed = listParamsSchema.parse({
    sort: first(params.sort),
    dir: first(params.dir),
    q: first(params.q),
  });
  if (!sortKeysFor(status).includes(parsed.sort)) return { sort: "added", dir: DEFAULT_DIR.added, q: parsed.q };
  return { sort: parsed.sort, dir: parsed.dir ?? DEFAULT_DIR[parsed.sort], q: parsed.q };
}

/** Tapping the active sort flips direction (like v1); a new sort starts at its default. */
export function nextSort(current: ListParams, key: SortKey): Pick<ListParams, "sort" | "dir"> {
  if (current.sort === key) {
    return { sort: key, dir: current.dir === "asc" ? "desc" : "asc" };
  }
  return { sort: key, dir: DEFAULT_DIR[key] };
}

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

/** "Order Made" means when it entered this list — listened_at for the Listened list. */
function orderMade(entry: SortableEntry): string {
  return entry.listenedAt ?? entry.addedAt;
}

export function sortEntries<T extends SortableEntry>(entries: T[], sort: SortKey, dir: SortDir): T[] {
  const sign = dir === "asc" ? 1 : -1;

  const compare = (a: T, b: T): number => {
    switch (sort) {
      case "title":
        return sign * collator.compare(a.album.name, b.album.name);
      case "artist":
        return sign * collator.compare(a.album.artist, b.album.artist);
      case "release": {
        // Unknown release dates always sink to the bottom
        if (!a.album.releaseDate || !b.album.releaseDate) {
          return Number(!a.album.releaseDate) - Number(!b.album.releaseDate);
        }
        return sign * a.album.releaseDate.localeCompare(b.album.releaseDate);
      }
      case "genre": {
        // Unknown genres always sink to the bottom
        if (!a.album.genre || !b.album.genre) {
          return Number(!a.album.genre) - Number(!b.album.genre);
        }
        return sign * collator.compare(a.album.genre, b.album.genre);
      }
      case "rating": {
        // Unrated albums always sink to the bottom
        if (!a.rating || !b.rating) return Number(!a.rating) - Number(!b.rating);
        return sign * (a.rating - b.rating);
      }
      case "added":
        return sign * orderMade(a).localeCompare(orderMade(b));
    }
  };

  const withinGroup = (a: T, b: T): number => {
    // Within a genre, group each artist's albums together, A→Z either way
    if (sort === "genre") {
      return collator.compare(a.album.artist, b.album.artist) || collator.compare(a.album.name, b.album.name);
    }
    // Within a rating, hearted albums come first
    if (sort === "rating") return Number(Boolean(b.hearted)) - Number(Boolean(a.hearted));
    return 0;
  };

  // Stable tiebreak so equal keys don't shuffle between renders
  return [...entries].sort(
    (a, b) =>
      compare(a, b) ||
      withinGroup(a, b) ||
      orderMade(b).localeCompare(orderMade(a)) ||
      a.id.localeCompare(b.id),
  );
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Every word in the query must appear in the title or artist, ignoring case and accents. */
export function filterEntries<T extends SortableEntry>(entries: T[], query: string): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return entries;

  return entries.filter((entry) => {
    const haystack = normalize(`${entry.album.name} ${entry.album.artist}`);
    return words.every((word) => haystack.includes(word));
  });
}
