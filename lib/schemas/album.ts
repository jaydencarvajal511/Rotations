import { z } from "zod";

/** Catalog-agnostic album shape used by the UI and the albums cache. */
export const albumSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  artist: z.string().min(1),
  coverUrl: z.url().nullable(),
  /** YYYY-MM-DD */
  releaseDate: z.iso.date().nullable(),
  /** Primary genre, e.g. "R&B". Null when the catalog doesn't say (or search results, which omit it). */
  genre: z.string().min(1).nullable(),
  /** Link back to the catalog's store page (required by Apple's terms near album art) */
  storeUrl: z.url().nullable(),
});

export type AlbumSummary = z.infer<typeof albumSummarySchema>;
