import { RatingBadge } from "@/components/lists/rating-badge";
import type { AlbumSummary } from "@/lib/schemas/album";
import type { Rating } from "@/lib/schemas/entry";
import { cn } from "@/lib/utils";

import { AlbumCover } from "./album-cover";

type Props = {
  album: AlbumSummary;
  onSelect: () => void;
  /** Card layout on wider screens (v1's 3-column grid); rows on mobile. */
  responsiveGrid?: boolean;
  /** Show the genre under the artist, e.g. while the list is sorted by genre. */
  showGenre?: boolean;
  /** A listened album's face, if rated. */
  rating?: Rating | null;
  /** Leave room on the right (or, as a card, along the bottom) for a button laid over the row. */
  reserveTrailing?: boolean;
};

export function AlbumRow({
  album,
  onSelect,
  responsiveGrid = false,
  showGenre = false,
  rating,
  reserveTrailing = false,
}: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-4 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        responsiveGrid && "sm:h-full sm:flex-col sm:justify-start sm:p-4 sm:text-center",
        reserveTrailing && "pr-14",
        reserveTrailing && responsiveGrid && "sm:pr-4 sm:pb-12",
      )}
    >
      <AlbumCover
        src={album.coverUrl}
        alt=""
        size={responsiveGrid ? 144 : 72}
        className={cn("rounded-lg", responsiveGrid && "size-18 sm:size-36")}
      />
      <span className={cn("flex min-w-0 flex-col gap-1", responsiveGrid && "sm:items-center")}>
        <span className="line-clamp-2 font-semibold">{album.name}</span>
        <span className="truncate text-sm text-muted-foreground">{album.artist}</span>
        {showGenre ? (
          <span className="truncate text-xs text-muted-foreground">{album.genre ?? "Unknown genre"}</span>
        ) : null}
        {rating ? <RatingBadge rating={rating} /> : null}
      </span>
    </button>
  );
}
