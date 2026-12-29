"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";

import { heartEntry, rateEntry, type EntryActionResult } from "@/lib/lists/actions";
import { HEART_LABEL, RATING_LABELS, RATINGS } from "@/lib/lists/reactions";
import type { Rating } from "@/lib/schemas/entry";
import { cn } from "@/lib/utils";

import { RATING_ICONS, type ReactionValue } from "./reaction-badge";

export type { ReactionValue };

type Props = {
  entryId: string;
  initial: ReactionValue;
  onChange?: (value: ReactionValue) => void;
};

const optionClass =
  "flex min-h-16 flex-col items-center justify-start gap-1 rounded-lg border px-1 pt-3 pb-2 text-center text-xs leading-tight font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60";

/**
 * Three faces and a heart. Each tap saves immediately and shows right away;
 * if the save fails it reverts and says why. Tapping the chosen face again
 * clears the rating.
 */
export function ReactionPicker({ entryId, initial, onChange }: Props) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(next: ReactionValue, action: () => Promise<EntryActionResult>) {
    const previous = value;
    setValue(next);
    setError(null);
    onChange?.(next);
    startTransition(async () => {
      const result = await action();
      if (result.status === "error") {
        setValue(previous);
        onChange?.(previous);
        setError(result.message);
      }
    });
  }

  function rate(rating: Rating) {
    const next = value.rating === rating ? null : rating;
    save({ ...value, rating: next }, () => rateEntry(entryId, next));
  }

  function toggleHeart() {
    const hearted = !value.hearted;
    save({ ...value, hearted }, () => heartEntry(entryId, hearted));
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <div role="group" aria-label="Your reaction" className="grid grid-cols-4 gap-2">
        {RATINGS.map((rating) => {
          const Icon = RATING_ICONS[rating];
          const selected = value.rating === rating;
          return (
            <button
              key={rating}
              type="button"
              aria-pressed={selected}
              disabled={pending}
              onClick={() => rate(rating)}
              className={cn(
                optionClass,
                selected ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              <Icon aria-hidden className="size-6" />
              {RATING_LABELS[rating]}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={value.hearted}
          disabled={pending}
          onClick={toggleHeart}
          className={cn(optionClass, value.hearted ? "border-primary text-primary-text" : "hover:bg-accent")}
        >
          <Heart aria-hidden className={cn("size-6", value.hearted && "fill-current")} />
          {HEART_LABEL}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
