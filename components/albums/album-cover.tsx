import { Disc3 } from "lucide-react";
import Image from "next/image";
import type React from "react";

import { cn } from "@/lib/utils";

type Props = {
  src: string | null;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
};

export function AlbumCover({ src, alt, size, className, priority }: Props) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        // A default size that a size class in className can override, like the <Image> below
        style={{ "--cover-size": `${size}px` } as React.CSSProperties}
        className={cn(
          "flex size-(--cover-size) shrink-0 items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <Disc3 aria-hidden className="size-1/2" />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0 object-cover", className)}
    />
  );
}
