"use client";

import { Dices, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AlbumCover } from "@/components/albums/album-cover";
import { EntryDetail } from "@/components/lists/entry-detail";
import { RatePrompt } from "@/components/lists/rate-prompt";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import type { EntryStatus, Rating } from "@/lib/schemas/entry";
import {
  ALL_SELECTED,
  filterPool,
  narrowsYears,
  pickRandom,
  spinOptions,
  type GenreKey,
  type Option,
  type SpinFilters,
} from "@/lib/spinner/pool";
import type { ListEntry } from "@/lib/supabase/entries";

import { CheckboxRow, FilterSection, selectionSummary } from "./filter-section";

const LIST_LABELS: Record<EntryStatus, string> = { want_to_listen: "Want to Listen", listened: "Listened" };

export function SpinnerView({ entries }: { entries: ListEntry[] }) {
  const [filters, setFilters] = useState<SpinFilters>(ALL_SELECTED);
  const [resultId, setResultId] = useState<string | null>(null);
  const [spins, setSpins] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);
  const [rating, setRating] = useState(false);

  const options = useMemo(() => spinOptions(entries), [entries]);
  const pool = useMemo(() => filterPool(entries, filters, options.yearBounds), [entries, filters, options]);
  // Look up by id so a removed album clears itself, and a moved one shows its new list
  const result = entries.find((e) => e.id === resultId) ?? null;

  if (entries.length === 0) return <EmptyCatalog />;

  function spin() {
    const next = pickRandom(pool, resultId);
    if (!next) return;
    setResultId(next.id);
    setSpins((n) => n + 1);
  }

  function update(next: Partial<SpinFilters>) {
    setFilters((current) => ({ ...current, ...next }));
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-semibold tracking-tight text-primary-text">Spin</h1>

      {result ? (
        <button
          key={spins}
          type="button"
          onClick={() => setDetailOpen(true)}
          aria-label={`${result.album.name} by ${result.album.artist}`}
          className="flex animate-in flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center duration-300 fade-in zoom-in-95 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <AlbumCover src={result.album.coverUrl} alt="" size={240} className="size-40 rounded-lg sm:size-60" />
          <span className="line-clamp-2 text-lg font-semibold">{result.album.name}</span>
          <span className="text-muted-foreground">{result.album.artist}</span>
          <span className="text-xs text-muted-foreground">{resultDetails(result)}</span>
        </button>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          <Dices aria-hidden className="size-12 text-primary-text" />
          <p className="max-w-xs">Can’t decide? Spin to pick a random album from your lists.</p>
        </div>
      )}

      <section aria-label="Filters" className="divide-y rounded-xl border bg-card">
        <FilterSection title="Lists" summary={listsSummary(filters.lists)}>
          {(Object.keys(LIST_LABELS) as EntryStatus[]).map((status) => (
            <CheckboxRow
              key={status}
              label={LIST_LABELS[status]}
              checked={filters.lists[status]}
              onCheckedChange={(checked) => update({ lists: { ...filters.lists, [status]: checked } })}
            />
          ))}
        </FilterSection>

        {options.ratings.length > 0 ? (
          <FilterSection title="Rating" summary={ratingSummary(options.ratings, filters)}>
            <p className="pb-1 text-xs text-muted-foreground">Applies to Listened albums.</p>
            {options.ratings.map((option) => (
              <CheckboxRow
                key={option.label}
                label={option.label}
                count={option.count}
                checked={!filters.excludedRatings.has(option.key)}
                onCheckedChange={(checked) => update({ excludedRatings: toggled(filters.excludedRatings, option.key, checked) })}
              />
            ))}
            <div className="mt-2 border-t pt-2">
              <CheckboxRow
                label="Only hearted albums"
                count={options.heartedCount}
                checked={filters.heartedOnly}
                onCheckedChange={(heartedOnly) => update({ heartedOnly })}
              />
            </div>
          </FilterSection>
        ) : null}

        <FilterSection
          title="Genres"
          summary={selectionSummary(countSelected(options.genres, filters.excludedGenres), options.genres.length)}
        >
          <OptionChecklist
            name="genres"
            options={options.genres}
            excluded={filters.excludedGenres}
            onChange={(excludedGenres) => update({ excludedGenres })}
          />
        </FilterSection>

        {options.yearBounds && options.yearBounds[0] < options.yearBounds[1] ? (
          <YearsFilter
            bounds={options.yearBounds}
            years={filters.years}
            onChange={(years) => update({ years })}
          />
        ) : null}

        <FilterSection
          title="Artists"
          summary={selectionSummary(countSelected(options.artists, filters.excludedArtists), options.artists.length)}
        >
          <OptionChecklist
            name="artists"
            searchable
            options={options.artists}
            excluded={filters.excludedArtists}
            onChange={(excludedArtists) => update({ excludedArtists })}
          />
        </FilterSection>
      </section>

      {/* Pinned above the bottom nav so it's reachable however far the filters scroll. It sticks
          to the viewport bottom and pads itself clear of the nav, so its background also fills
          the strip behind the nav; the negative margin cancels the layout's padding for the nav. */}
      <div className="sticky bottom-0 mt-auto -mb-[calc(4.5rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-background from-85% pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        <Button size="lg" className="h-12 w-full text-base" onClick={spin} disabled={pool.length === 0}>
          <Dices aria-hidden />
          {pool.length === 0
            ? "No albums match these filters"
            : `Spin · ${pool.length} ${pool.length === 1 ? "album" : "albums"}`}
        </Button>
      </div>

      <Dialog
        open={detailOpen && result !== null}
        onOpenChange={(open) => {
          setDetailOpen(open);
          if (!open) setRating(false);
        }}
      >
        {result && rating ? (
          <RatePrompt key={`rate-${result.id}`} entryId={result.id} album={result.album} />
        ) : result ? (
          <EntryDetail key={result.id} entry={result} onMarkedListened={() => setRating(true)} />
        ) : null}
      </Dialog>
    </main>
  );
}

function resultDetails(entry: ListEntry): string {
  const year = entry.album.releaseDate?.slice(0, 4);
  return [entry.album.genre, year, LIST_LABELS[entry.status]].filter(Boolean).join(" · ");
}

function listsSummary(lists: SpinFilters["lists"]): string {
  if (lists.want_to_listen && lists.listened) return "Both";
  if (lists.want_to_listen) return LIST_LABELS.want_to_listen;
  if (lists.listened) return LIST_LABELS.listened;
  return "None";
}

/** "All", "2 of 4", "Hearted only", or both, e.g. "Hearted · 2 of 4". */
function ratingSummary(options: Option<Rating | null>[], filters: SpinFilters): string {
  const selected = countSelected(options, filters.excludedRatings);
  const ratings = selected === options.length ? null : selectionSummary(selected, options.length);
  if (filters.heartedOnly) return ratings ? `Hearted · ${ratings}` : "Hearted only";
  return ratings ?? "All";
}

/** A copy of an exclusion set with `key` included (checked) or excluded (unchecked). */
function toggled<K>(excluded: ReadonlySet<K>, key: K, checked: boolean): ReadonlySet<K> {
  const next = new Set(excluded);
  if (checked) next.delete(key);
  else next.add(key);
  return next;
}

function countSelected<K>(options: Option<K>[], excluded: ReadonlySet<K>): number {
  return options.filter((o) => !excluded.has(o.key)).length;
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Checkboxes for genres or artists, with select all / none (scoped to the search, if any). */
function OptionChecklist<K extends GenreKey>({
  name,
  options,
  excluded,
  onChange,
  searchable = false,
}: {
  name: string;
  options: Option<K>[];
  excluded: ReadonlySet<K>;
  onChange: (excluded: ReadonlySet<K>) => void;
  searchable?: boolean;
}) {
  const [query, setQuery] = useState("");
  const visible = query ? options.filter((o) => normalize(o.label).includes(normalize(query.trim()))) : options;

  function setAll(selected: boolean) {
    const next = new Set(excluded);
    for (const option of visible) {
      if (selected) next.delete(option.key);
      else next.add(option.key);
    }
    onChange(next);
  }

  function toggle(key: K, selected: boolean) {
    const next = new Set(excluded);
    if (selected) next.delete(key);
    else next.add(key);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      {searchable ? (
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={`Search ${name}`}
            placeholder={`Search ${name}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 pl-9 text-base"
          />
        </div>
      ) : null}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setAll(true)}>
          Select all
        </Button>
        <Button variant="outline" size="sm" onClick={() => setAll(false)}>
          Select none
        </Button>
      </div>
      <div role="group" aria-label={name} className="flex max-h-72 flex-col overflow-y-auto">
        {visible.map((option) => (
          <CheckboxRow
            key={option.label}
            label={option.label}
            count={option.count}
            checked={!excluded.has(option.key)}
            onCheckedChange={(checked) => toggle(option.key, checked)}
          />
        ))}
        {visible.length === 0 ? <p className="py-2 text-sm text-muted-foreground">No {name} match “{query}”.</p> : null}
      </div>
    </div>
  );
}

function YearsFilter({
  bounds,
  years,
  onChange,
}: {
  bounds: readonly [number, number];
  years: SpinFilters["years"];
  onChange: (years: SpinFilters["years"]) => void;
}) {
  const [from, to] = years ?? bounds;
  const summary = narrowsYears(years, bounds) ? `${from}–${to}` : `All (${bounds[0]}–${bounds[1]})`;

  return (
    <FilterSection title="Years" summary={summary}>
      <div className="flex flex-col gap-4 pt-2">
        <p className="text-center text-sm font-medium tabular-nums" aria-hidden>
          {from} – {to}
        </p>
        <Slider
          min={bounds[0]}
          max={bounds[1]}
          step={1}
          value={[from, to]}
          thumbLabels={["From year", "To year"]}
          // Years, not quantities: "1977", never "1,977"
          format={{ useGrouping: false }}
          onValueChange={(value) => {
            const [nextFrom = bounds[0], nextTo = bounds[1]] = Array.isArray(value) ? value : [value];
            // Back at the full range means "every year", which also keeps albums without one
            onChange(nextFrom === bounds[0] && nextTo === bounds[1] ? null : [nextFrom, nextTo]);
          }}
        />
        <div className="flex justify-between text-xs text-muted-foreground tabular-nums" aria-hidden>
          <span>{bounds[0]}</span>
          <span>{bounds[1]}</span>
        </div>
      </div>
    </FilterSection>
  );
}

function EmptyCatalog() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-semibold tracking-tight text-primary-text">Spin</h1>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center text-muted-foreground">
        <Dices aria-hidden className="size-12 text-primary-text" />
        <p className="max-w-xs">Save some albums first, then spin to pick one at random.</p>
        <Link href="/search" className={buttonVariants()}>
          <Search aria-hidden />
          Search for albums
        </Link>
      </div>
    </main>
  );
}
