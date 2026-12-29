import type { Rating } from "@/lib/schemas/entry";

/** Worst to best, the order the faces appear in. */
export const RATINGS: readonly Rating[] = [1, 2, 3];

export const RATING_LABELS: Record<Rating, string> = {
  1: "Not for me",
  2: "It was okay",
  3: "Liked it",
};
