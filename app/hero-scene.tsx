"use client";

import { useEffect, useRef } from "react";

export function HeroScene() {
  const target = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const options = { alpha: true, antialias: element.clientWidth >= 540, powerPreference: "low-power" } as const;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", options);
      // Leave the static composition in place when WebGL2 is unavailable.
      if (!(context instanceof WebGL2RenderingContext)) return;

      const release = () => context.getExtension("WEBGL_lose_context")?.loseContext();
      import("./beyond-scene").then(({ mountBeyondScene }) => {
        if (cancelled) { release(); return; }
        dispose = mountBeyondScene(element, canvas, context);
      }).catch(release);
    });

    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
      dispose?.();
    };
  }, []);

  return <div className="beyond-scene" ref={target} aria-hidden="true"/>;
}
