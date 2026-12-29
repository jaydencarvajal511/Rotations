import { Frown, Meh, Smile, type LucideIcon } from "lucide-react";

import { RATING_LABELS } from "@/lib/lists/ratings";
import type { Rating } from "@/lib/schemas/entry";

export const RATING_ICONS: Record<Rating, LucideIcon> = { 1: Frown, 2: Meh, 3: Smile };

/** Read-only face for list rows. Renders nothing when unrated. */
export function RatingBadge({ rating }: { rating: Rating | null }) {
  if (!rating) return null;
  const Icon = RATING_ICONS[rating];
  return (
    <span className="flex items-center text-primary-text">
      <Icon aria-hidden className="size-4" />
      <span className="sr-only">{RATING_LABELS[rating]}</span>
    </span>
  );
}
