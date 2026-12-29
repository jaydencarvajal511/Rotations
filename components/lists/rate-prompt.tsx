"use client";

import { useState } from "react";

import { AlbumDetailHeader } from "@/components/albums/album-detail-header";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent } from "@/components/ui/dialog";
import type { AlbumSummary } from "@/lib/schemas/album";

import { ReactionPicker, type ReactionValue } from "./reaction-picker";

/**
 * The step right after an album is marked as listened: one tap to react,
 * or skip. Works from a snapshot of the album, because the entry may
 * already have left the list the user was looking at.
 */
export function RatePrompt({ entryId, album }: { entryId: string; album: AlbumSummary }) {
  const [reacted, setReacted] = useState(false);

  return (
    <DialogContent className="gap-5">
      <AlbumDetailHeader album={album} />
      <div className="flex flex-col items-center gap-3">
        <p className="font-medium">How was it?</p>
        <ReactionPicker
          entryId={entryId}
          initial={{ rating: null, hearted: false }}
          onChange={(value: ReactionValue) => setReacted(value.rating !== null || value.hearted)}
        />
        <DialogClose render={<Button variant={reacted ? "default" : "outline"} size="lg" className="w-full" />}>
          {reacted ? "Done" : "Skip"}
        </DialogClose>
      </div>
    </DialogContent>
  );
}
