"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useTransition } from "react";

import { heartEntry } from "@/lib/lists/actions";
import { cn } from "@/lib/utils";

type Props = {
  entryId: string;
  albumName: string;
  hearted: boolean;
  onError: (message: string) => void;
  className?: string;
};

/**
 * The heart on a Listened row, separate from the rating. Flips at once; the
 * server's refreshed list confirms it, and a failed save falls back on its own.
 */
export function HeartToggle({ entryId, albumName, hearted, onError, className }: Props) {
  const [shown, setShown] = useOptimistic(hearted);
  const [, startTransition] = useTransition();

  function toggle() {
    const next = !shown;
    startTransition(async () => {
      setShown(next);
      const result = await heartEntry(entryId, next);
      if (result.status === "error") onError(result.message);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={shown}
      aria-label={`Heart ${albumName}`}
      className={cn(
        "flex size-10 items-center justify-center rounded-full transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        shown ? "text-primary-text" : "text-muted-foreground",
        className,
      )}
    >
      <Heart aria-hidden className={cn("size-5", shown && "fill-current")} />
    </button>
  );
}
