import { describe, expect, it } from "vitest";

import { filterEntries, nextSort, parseListParams, sortEntries, sortKeysFor, type SortableEntry } from "./sort";

function entry(
  id: string,
  name: string,
  artist: string,
  releaseDate: string | null,
  addedAt: string,
  listenedAt: string | null = null,
  genre: string | null = null,
): SortableEntry {
  return { id, addedAt, listenedAt, album: { name, artist, releaseDate, genre } };
}

const entries = [
  entry("a", "folklore", "Taylor Swift", "2020-07-24", "2026-01-03T00:00:00Z"),
  entry("b", "Back to Black", "Amy Winehouse", "2006-10-27", "2026-01-01T00:00:00Z"),
  entry("c", "Isolation", "Kali Uchis", null, "2026-01-02T00:00:00Z"),
  entry("d", "Élan", "Ágnes", "1999-01-01", "2026-01-04T00:00:00Z"),
];
const ids = (list: SortableEntry[]) => list.map((e) => e.id);

describe("sortEntries", () => {
  it("orders by date added, newest first by default", () => {
    expect(ids(sortEntries(entries, "added", "desc"))).toEqual(["d", "a", "c", "b"]);
  });

  it("uses listened_at for order made once an album is listened", () => {
    const listened = [
      entry("x", "X", "A", null, "2026-01-01T00:00:00Z", "2026-03-01T00:00:00Z"),
      entry("y", "Y", "A", null, "2026-02-01T00:00:00Z", "2026-02-15T00:00:00Z"),
    ];
    expect(ids(sortEntries(listened, "added", "desc"))).toEqual(["x", "y"]);
  });

  it("sorts titles case- and accent-insensitively", () => {
    expect(ids(sortEntries(entries, "title", "asc"))).toEqual(["b", "d", "a", "c"]);
    expect(ids(sortEntries(entries, "title", "desc"))).toEqual(["c", "a", "d", "b"]);
  });

  it("sorts by artist", () => {
    expect(ids(sortEntries(entries, "artist", "asc"))).toEqual(["d", "b", "c", "a"]);
  });

  it("keeps unknown release dates last in both directions", () => {
    expect(ids(sortEntries(entries, "release", "desc"))).toEqual(["a", "b", "d", "c"]);
    expect(ids(sortEntries(entries, "release", "asc"))).toEqual(["d", "b", "a", "c"]);
  });

  it("groups by genre, then artist and title, with unknown genres last", () => {
    const byGenre = [
      entry("pop", "Midnights", "Taylor Swift", null, "2026-01-01T00:00:00Z", null, "Pop"),
      entry("rnb2", "Isolation", "Kali Uchis", null, "2026-01-02T00:00:00Z", null, "R&B"),
      entry("none", "Untitled", "Someone", null, "2026-01-03T00:00:00Z", null, null),
      entry("rnb1b", "Frank", "Amy Winehouse", null, "2026-01-04T00:00:00Z", null, "R&B"),
      entry("alt", "OK Computer", "Radiohead", null, "2026-01-05T00:00:00Z", null, "alternative"),
      entry("rnb1a", "Back to Black", "Amy Winehouse", null, "2026-01-06T00:00:00Z", null, "R&B"),
    ];
    expect(ids(sortEntries(byGenre, "genre", "asc"))).toEqual(["alt", "pop", "rnb1a", "rnb1b", "rnb2", "none"]);
    // Reversing flips the genre order but keeps artists A→Z within each genre
    expect(ids(sortEntries(byGenre, "genre", "desc"))).toEqual(["rnb1a", "rnb1b", "rnb2", "pop", "alt", "none"]);
  });

  it("orders by rating best first, hearted first within a rating, unrated last", () => {
    const rated = (id: string, rating: 1 | 2 | 3 | null, hearted = false): SortableEntry => ({
      ...entry(id, id, "A", null, "2026-01-01T00:00:00Z", "2026-02-01T00:00:00Z"),
      rating,
      hearted,
    });
    const list = [rated("meh", 2), rated("none", null), rated("loved", 3), rated("lovedHeart", 3, true), rated("no", 1)];
    expect(ids(sortEntries(list, "rating", "desc"))).toEqual(["lovedHeart", "loved", "meh", "no", "none"]);
    expect(ids(sortEntries(list, "rating", "asc"))).toEqual(["no", "meh", "lovedHeart", "loved", "none"]);
  });

  it("does not mutate the input", () => {
    const copy = [...entries];
    sortEntries(entries, "title", "asc");
    expect(entries).toEqual(copy);
  });
});

describe("filterEntries", () => {
  it("matches title or artist, ignoring case", () => {
    expect(ids(filterEntries(entries, "AMY"))).toEqual(["b"]);
    expect(ids(filterEntries(entries, "folk"))).toEqual(["a"]);
  });

  it("ignores accents in both query and data", () => {
    expect(ids(filterEntries(entries, "agnes"))).toEqual(["d"]);
    expect(ids(filterEntries(entries, "élan"))).toEqual(["d"]);
  });

  it("requires every word to match", () => {
    expect(ids(filterEntries(entries, "black amy"))).toEqual(["b"]);
    expect(ids(filterEntries(entries, "black taylor"))).toEqual([]);
  });

  it("returns everything for a blank query", () => {
    expect(filterEntries(entries, "   ")).toBe(entries);
  });
});

describe("parseListParams", () => {
  it("defaults to order made, newest first", () => {
    expect(parseListParams({}, "listened")).toEqual({ sort: "added", dir: "desc", q: "" });
  });

  it("uses the sort's default direction when none is given", () => {
    expect(parseListParams({ sort: "title" }, "listened")).toEqual({ sort: "title", dir: "asc", q: "" });
    expect(parseListParams({ sort: "genre" }, "listened")).toEqual({ sort: "genre", dir: "asc", q: "" });
  });

  it("falls back on invalid values instead of throwing", () => {
    expect(parseListParams({ sort: "plays", dir: "sideways", q: "x".repeat(500) }, "listened")).toEqual({
      sort: "added",
      dir: "desc",
      q: "",
    });
  });

  it("takes the first value of repeated params", () => {
    expect(parseListParams({ sort: ["artist", "title"], q: ["amy"] }, "listened")).toMatchObject({
      sort: "artist",
      q: "amy",
    });
  });
});

describe("sortKeysFor", () => {
  it("only offers the rating sort on Listened", () => {
    expect(sortKeysFor("listened")).toContain("rating");
    expect(sortKeysFor("want_to_listen")).not.toContain("rating");
  });

  it("falls back from a rating sort on Want to Listen", () => {
    expect(parseListParams({ sort: "rating", q: "amy" }, "want_to_listen")).toEqual({
      sort: "added",
      dir: "desc",
      q: "amy",
    });
    expect(parseListParams({ sort: "rating" }, "listened")).toEqual({ sort: "rating", dir: "desc", q: "" });
  });
});

describe("nextSort", () => {
  it("flips direction when tapping the active sort", () => {
    expect(nextSort({ sort: "title", dir: "asc", q: "" }, "title")).toEqual({ sort: "title", dir: "desc" });
  });

  it("resets to the default direction for a new sort", () => {
    expect(nextSort({ sort: "title", dir: "desc", q: "" }, "release")).toEqual({
      sort: "release",
      dir: "desc",
    });
  });
});
