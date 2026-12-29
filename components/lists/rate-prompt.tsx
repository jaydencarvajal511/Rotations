"use client";

import { useState } from "react";

import { AlbumDetailHeader } from "@/components/albums/album-detail-header";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent } from "@/components/ui/dialog";
import type { AlbumSummary } from "@/lib/schemas/album";

import { RatingPicker } from "./rating-picker";

/**
 * The step right after an album is marked as listened: one tap to rate, or
 * skip. Works from a snapshot of the album, because the entry may already
 * have left the list the user was looking at.
 */
export function RatePrompt({ entryId, album }: { entryId: string; album: AlbumSummary }) {
  const [rated, setRated] = useState(false);

  return (
    <DialogContent className="gap-5">
      <AlbumDetailHeader album={album} />
      <div className="flex flex-col items-center gap-3">
        <p className="font-medium">How was it?</p>
        <RatingPicker entryId={entryId} initial={null} onChange={(rating) => setRated(rating !== null)} />
        <DialogClose render={<Button variant={rated ? "default" : "outline"} size="lg" className="w-full" />}>
          {rated ? "Done" : "Skip"}
        </DialogClose>
      </div>
    </DialogContent>
  );
}
