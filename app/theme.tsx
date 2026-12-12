"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const eventName = "portfolio-theme-change";
const preference = "(prefers-color-scheme: dark)";

function subscribe(update: () => void) {
  const media = window.matchMedia(preference);
  window.addEventListener(eventName, update);
  window.addEventListener("storage", update);
  media.addEventListener("change", update);
  return () => {
    window.removeEventListener(eventName, update);
    window.removeEventListener("storage", update);
    media.removeEventListener("change", update);
  };
}

function current() {
  return document.documentElement.dataset.theme ??
    (window.matchMedia(preference).matches ? "dark" : "light");
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, current, () => "dark") === "dark";

  function toggle() {
    const value = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = value;
    try { window.localStorage.setItem("portfolio-theme", value); } catch {}
    window.dispatchEvent(new Event(eventName));
  }

  return <button type="button" className="icon-button theme-toggle" onClick={toggle}
    aria-label="Dark theme" aria-pressed={dark} title="Switch color theme">
    <Sun className="theme-sun" size={19} aria-hidden="true"/>
    <Moon className="theme-moon" size={19} aria-hidden="true"/>
  </button>;
}
