"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import type { PortfolioImage } from "../lib/portfolio";

export function AssetImage({ asset, portrait, children }: {
  asset: PortfolioImage;
  portrait?: boolean;
  children: ReactNode;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return <div className={portrait ? "asset-frame portrait-frame" : "asset-frame"}>
    {!loaded && children}
    {!failed && <Image
      src={asset.src}
      alt={asset.alt}
      fill
      style={{ objectFit: "contain" }}
      // Serve edited local assets and GitHub's original raster files directly.
      unoptimized
      loading="lazy"
      referrerPolicy="no-referrer"
      className={loaded ? "asset-loaded" : undefined}
      onLoad={() => setLoaded(true)}
      onError={() => { setFailed(true); setLoaded(false); }}
    />}
  </div>;
}
