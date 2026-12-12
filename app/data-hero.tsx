"use client";

import { useEffect, useRef, useState } from "react";
import { HeroScene } from "./hero-scene";
import { MotionControls } from "./interactive";

const stages = [
  { label: "Raw Data", description: "Scattered observations arrive in different shapes and formats." },
  { label: "Processing", description: "Cleaning and feature extraction turn observations into consistent inputs." },
  { label: "Learning", description: "Signals pass through connected layers that can learn patterns from examples." },
  { label: "Insights", description: "Grouped patterns can support interpretation and predictions." },
];

export function DataHero() {
  const figure = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const target = figure.current;
    const update = (event: Event) => setActive((event as CustomEvent<number>).detail);
    target?.addEventListener("hero-stage", update);
    return () => target?.removeEventListener("hero-stage", update);
  }, []);

  function choose(stage: number) {
    const next = selected === stage ? null : stage;
    setSelected(next);
    figure.current?.dispatchEvent(new CustomEvent("hero-select", { detail: next ?? -1 }));
  }

  return <figure className="hero-art data-art" ref={figure} data-selected-stage={selected ?? undefined} aria-label="From data to intelligence">
    <div className="data-frame">
      <div className="data-fallback" role="img" aria-label="Scattered observations form a grid, pass through connected layers, and emerge as three distinct clusters."/>
      <HeroScene/>
    </div>
    <figcaption className="data-caption">
      <div className="data-caption-heading"><p>From data to intelligence</p><MotionControls/></div>
      <div className="data-stages" role="group" aria-label="Explore visualization stages">
        {stages.map(({ label }, index) => <button type="button" key={label}
          aria-pressed={selected === index} data-current={(selected ?? active) === index}
          aria-describedby="data-stage-description" onClick={() => choose(index)}>{label}</button>)}
      </div>
      <p id="data-stage-description">{stages[selected ?? active].description}</p>
      <p className="data-note">Conceptual visualization</p>
    </figcaption>
  </figure>;
}
