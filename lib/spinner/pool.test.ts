import { describe, expect, it } from "vitest";

import {
  ALL_SELECTED,
  filterPool,
  narrowsYears,
  pickRandom,
  spinOptions,
  type SpinFilters,
  type SpinnableEntry,
} from "./pool";

function entry(
  id: string,
  artist: string,
  genre: string | null,
  releaseDate: string | null,
  status: SpinnableEntry["status"] = "want_to_listen",
  rating: SpinnableEntry["rating"] = null,
  hearted = false,
): SpinnableEntry {
  return { id, status, rating, hearted, album: { artist, genre, releaseDate } };
}

const entries = [
  entry("blonde", "Frank Ocean", "R&B", "2016-08-20"),
  entry("orange", "Frank Ocean", "R&B", "2012-07-10", "listened", 3, true),
  entry("rumours", "Fleetwood Mac", "Rock", "1977-02-04", "listened", null),
  entry("igor", "Tyler, The Creator", "Rap/Hip Hop", "2019-05-17"),
  entry("mystery", "Ágnes", null, null),
];
const ids = (list: SpinnableEntry[]) => list.map((e) => e.id);
const { yearBounds } = spinOptions(entries);
const filters = (overrides: Partial<SpinFilters>): SpinFilters => ({ ...ALL_SELECTED, ...overrides });

describe("spinOptions", () => {
  it("lists genres A→Z with counts and Unknown last", () => {
    expect(spinOptions(entries).genres).toEqual([
      { key: "R&B", label: "R&B", count: 2 },
      { key: "Rap/Hip Hop", label: "Rap/Hip Hop", count: 1 },
      { key: "Rock", label: "Rock", count: 1 },
      { key: null, label: "Unknown", count: 1 },
    ]);
  });

  it("lists artists A→Z ignoring case and accents", () => {
    expect(spinOptions(entries).artists.map((a) => [a.label, a.count])).toEqual([
      ["Ágnes", 1],
      ["Fleetwood Mac", 1],
      ["Frank Ocean", 2],
      ["Tyler, The Creator", 1],
    ]);
  });

  it("spans the oldest to newest release year", () => {
    expect(yearBounds).toEqual([1977, 2019]);
    expect(spinOptions([entry("x", "A", null, null)]).yearBounds).toBeNull();
    expect(spinOptions([]).genres).toEqual([]);
  });
});

describe("filterPool", () => {
  it("starts with every album in both lists", () => {
    expect(ids(filterPool(entries, ALL_SELECTED, yearBounds))).toEqual(ids(entries));
  });

  it("filters by list", () => {
    const listened = filters({ lists: { want_to_listen: false, listened: true } });
    expect(ids(filterPool(entries, listened, yearBounds))).toEqual(["orange", "rumours"]);
    const neither = filters({ lists: { want_to_listen: false, listened: false } });
    expect(filterPool(entries, neither, yearBounds)).toEqual([]);
  });

  it("excludes unselected genres, including Unknown", () => {
    const result = filterPool(entries, filters({ excludedGenres: new Set(["R&B", null]) }), yearBounds);
    expect(ids(result)).toEqual(["rumours", "igor"]);
  });

  it("excludes unselected artists", () => {
    const result = filterPool(entries, filters({ excludedArtists: new Set(["Frank Ocean"]) }), yearBounds);
    expect(ids(result)).toEqual(["rumours", "igor", "mystery"]);
  });

  it("keeps albums without a year until the year range is narrowed", () => {
    expect(ids(filterPool(entries, filters({ years: [1977, 2019] }), yearBounds))).toContain("mystery");
    expect(ids(filterPool(entries, filters({ years: [2010, 2019] }), yearBounds))).toEqual([
      "blonde",
      "orange",
      "igor",
    ]);
  });

  it("includes both ends of the year range", () => {
    expect(ids(filterPool(entries, filters({ years: [2012, 2016] }), yearBounds))).toEqual(["blonde", "orange"]);
  });

  it("combines filters", () => {
    const result = filterPool(
      entries,
      filters({ lists: { want_to_listen: true, listened: false }, excludedGenres: new Set(["Rap/Hip Hop"]) }),
      yearBounds,
    );
    expect(ids(result)).toEqual(["blonde", "mystery"]);
  });
});

describe("rating filters", () => {
  it("offers each face and Unrated, counting Listened albums", () => {
    expect(spinOptions(entries).ratings).toEqual([
      { key: 3, label: "Liked it", count: 1 },
      { key: 2, label: "It was okay", count: 0 },
      { key: 1, label: "Not for me", count: 0 },
      { key: null, label: "Unrated", count: 1 },
    ]);
    expect(spinOptions(entries).heartedCount).toBe(1);
    expect(spinOptions(entries.filter((e) => e.status === "want_to_listen")).ratings).toEqual([]);
  });

  it("only filters Listened albums by rating", () => {
    const result = filterPool(entries, filters({ excludedRatings: new Set([null]) }), yearBounds);
    // Rumours (listened, unrated) goes; unrated Want to Listen albums stay
    expect(ids(result)).toEqual(["blonde", "orange", "igor", "mystery"]);
  });

  it("can narrow to hearted albums", () => {
    expect(ids(filterPool(entries, filters({ heartedOnly: true }), yearBounds))).toEqual(["orange"]);
  });
});

describe("narrowsYears", () => {
  it("is false for no range or the full range", () => {
    expect(narrowsYears(null, [1977, 2019])).toBe(false);
    expect(narrowsYears([1977, 2019], [1977, 2019])).toBe(false);
    expect(narrowsYears([1980, 2019], null)).toBe(false);
  });

  it("is true when either end moves in", () => {
    expect(narrowsYears([1978, 2019], [1977, 2019])).toBe(true);
    expect(narrowsYears([1977, 2018], [1977, 2019])).toBe(true);
  });
});

describe("pickRandom", () => {
  const pool = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("maps the random number onto the pool", () => {
    expect(pickRandom(pool, null, () => 0)?.id).toBe("a");
    expect(pickRandom(pool, null, () => 0.5)?.id).toBe("b");
    expect(pickRandom(pool, null, () => 0.999)?.id).toBe("c");
  });

  it("never repeats the previous pick when there's another option", () => {
    for (const r of [0, 0.5, 0.999]) {
      expect(pickRandom(pool, "a", () => r)?.id).not.toBe("a");
    }
  });

  it("repeats when the previous pick is the only album left", () => {
    expect(pickRandom([{ id: "a" }], "a", () => 0)?.id).toBe("a");
  });

  it("returns null for an empty pool", () => {
    expect(pickRandom([], null)).toBeNull();
  });
});
