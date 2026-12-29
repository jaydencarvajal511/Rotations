"use client";

import { useState, useTransition } from "react";

import { rateEntry } from "@/lib/lists/actions";
import { RATING_LABELS, RATINGS } from "@/lib/lists/ratings";
import type { Rating } from "@/lib/schemas/entry";
import { cn } from "@/lib/utils";

import { RATING_ICONS } from "./rating-badge";

type Props = {
  entryId: string;
  initial: Rating | null;
  onChange?: (rating: Rating | null) => void;
};

/**
 * The three faces. Each tap saves immediately and shows right away; if the
 * save fails it reverts and says why. Tapping the chosen face again clears
 * the rating. (The heart is separate: it lives on the Listened rows.)
 */
export function RatingPicker({ entryId, initial, onChange }: Props) {
  const [rating, setRating] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function rate(choice: Rating) {
    const previous = rating;
    const next = rating === choice ? null : choice;
    setRating(next);
    setError(null);
    onChange?.(next);
    startTransition(async () => {
      const result = await rateEntry(entryId, next);
      if (result.status === "error") {
        setRating(previous);
        onChange?.(previous);
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <div role="group" aria-label="Your rating" className="grid grid-cols-3 gap-2">
        {RATINGS.map((option) => {
          const Icon = RATING_ICONS[option];
          const selected = rating === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              disabled={pending}
              onClick={() => rate(option)}
              className={cn(
                // Faces line up along the top even when a label wraps
                "flex min-h-16 flex-col items-center justify-start gap-1 rounded-lg border px-1 pt-3 pb-2 text-center text-xs leading-tight font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60",
                selected ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              <Icon aria-hidden className="size-6" />
              {RATING_LABELS[option]}
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
