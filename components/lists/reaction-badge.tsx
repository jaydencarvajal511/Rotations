import { Frown, Heart, Meh, Smile, type LucideIcon } from "lucide-react";

import { describeReaction } from "@/lib/lists/reactions";
import type { Rating } from "@/lib/schemas/entry";

export const RATING_ICONS: Record<Rating, LucideIcon> = { 1: Frown, 2: Meh, 3: Smile };

export type ReactionValue = { rating: Rating | null; hearted: boolean };

/** Read-only face and heart for list rows. Renders nothing for no reaction. */
export function ReactionBadge({ rating, hearted }: ReactionValue) {
  if (!rating && !hearted) return null;
  const Icon = rating ? RATING_ICONS[rating] : null;
  return (
    <span className="flex items-center gap-1.5 text-primary-text">
      {Icon ? <Icon aria-hidden className="size-4" /> : null}
      {hearted ? <Heart aria-hidden className="size-4 fill-current" /> : null}
      <span className="sr-only">{describeReaction(rating, hearted)}</span>
    </span>
  );
}
