import type { Rating } from "@/lib/schemas/entry";

/** Worst to best, the order the faces appear in. */
export const RATINGS: readonly Rating[] = [1, 2, 3];

export const RATING_LABELS: Record<Rating, string> = {
  1: "Not for me",
  2: "It was okay",
  3: "Liked it",
};

export const HEART_LABEL = "Hearted";

/** "Liked it, Hearted" — for screen readers and summaries. Empty if there's no reaction. */
export function describeReaction(rating: Rating | null, hearted: boolean): string {
  return [rating ? RATING_LABELS[rating] : null, hearted ? HEART_LABEL : null].filter(Boolean).join(", ");
}
