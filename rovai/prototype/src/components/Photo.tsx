"use client";
// A next/image that arrives softly: the photo fades in with a hint of settle once it has loaded,
// instead of popping in line by line (globals.css .photo-in). The sunken frame behind it shows meanwhile.
// If loading fails it still turns visible, so the alt text and the frame never stay hidden.
import Image from "next/image";
import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Photo({ className, onLoad, onError, ...rest }: ComponentProps<typeof Image>) {
  const [loaded, setLoaded] = useState(false);
  return (
    <Image
      {...rest}
      data-loaded={loaded}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        setLoaded(true);
        onError?.(e);
      }}
      className={cn("photo-in", className)}
    />
  );
}
