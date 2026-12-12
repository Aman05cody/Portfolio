"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { HeroScene } from "./hero-scene";
import { MotionControls } from "./interactive";

const stages = [
  { label: "Complexity", description: "A three-dimensional view of five-feature synthetic observations." },
  { label: "Projection", description: "The points move onto the first two principal components as the third fades out." },
  { label: "Clarity", description: "The projection reveals three groups from the synthetic dataset." },
];

export function DataHero() {
  const figure = useRef<HTMLElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const [active, setActive] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const target = figure.current;
    const update = (event: Event) => setActive((event as CustomEvent<number>).detail);
    target?.addEventListener("hero-stage", update);
    return () => target?.removeEventListener("hero-stage", update);
  }, []);

  function select(next: number | null) {
    setSelected(next);
    figure.current?.dispatchEvent(new CustomEvent("hero-select", { detail: next ?? -1 }));
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary || figure.current?.classList.contains("has-webgl")) return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (start?.id !== event.pointerId) return;
    swipe.current = null;
    if (figure.current?.classList.contains("has-webgl")) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 30 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    const step = dx < 0 ? 1 : -1;
    select(((selected ?? 1) + step + stages.length) % stages.length);
  }

  return <figure className="hero-art data-art" ref={figure} data-selected-stage={selected ?? undefined}
    aria-labelledby="beyond-dimensions-title" aria-describedby="beyond-dimensions-caption">
    <div className="data-frame" onPointerDown={startSwipe} onPointerUp={finishSwipe}
      onPointerCancel={() => { swipe.current = null; }}>
      <div className="data-fallback" role="img"
        aria-label={stages[selected ?? 1].description}/>
      <HeroScene/>
    </div>
    <figcaption className="data-caption">
      <div className="data-caption-heading">
        <div>
          <p id="beyond-dimensions-title">Beyond Dimensions</p>
          <p id="beyond-dimensions-caption">From complexity to clarity.</p>
        </div>
        <MotionControls/>
      </div>
      <div className="data-stages" role="group" aria-label="Explore visualization stages">
        {stages.map(({ label }, index) => <button type="button" key={label}
          aria-pressed={selected === index} data-current={(selected ?? active) === index}
          aria-describedby="data-stage-description" onClick={() => select(selected === index ? null : index)}>
            <span aria-hidden="true">0{index + 1} — </span>{label}
          </button>)}
      </div>
      <p id="data-stage-description">{stages[selected ?? active].description}</p>
      <p className="data-note">PCA on synthetic data</p>
    </figcaption>
  </figure>;
}
