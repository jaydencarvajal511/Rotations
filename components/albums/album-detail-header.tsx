import { ExternalLink } from "lucide-react";

import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATALOG_NAME } from "@/lib/catalog/links";
import type { AlbumSummary } from "@/lib/schemas/album";

import { AlbumCover } from "./album-cover";

/** Cover, "artist • year • genre", and title — v1's album popup layout. */
export function AlbumDetailHeader({ album }: { album: AlbumSummary }) {
  const year = album.releaseDate?.slice(0, 4);
  return (
    <div className="flex flex-col items-center gap-3 pt-4 text-center">
      <AlbumCover
        src={album.coverUrl}
        alt={`Cover of ${album.name}`}
        size={240}
        priority
        className="rounded-xl"
      />
      <DialogDescription className="flex flex-wrap justify-center gap-x-2 font-medium text-primary-text">
        <span>{album.artist}</span>
        {year ? (
          <>
            <span aria-hidden>•</span>
            <span>{year}</span>
          </>
        ) : null}
        {album.genre ? (
          <>
            <span aria-hidden>•</span>
            <span>{album.genre}</span>
          </>
        ) : null}
      </DialogDescription>
      <DialogTitle className="text-lg leading-snug">{album.name}</DialogTitle>
    </div>
  );
}

/** Links the album back to the catalog it came from. */
export function StoreLink({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:underline"
    >
      View on {CATALOG_NAME} <ExternalLink aria-hidden className="size-3" />
    </a>
  );
}
