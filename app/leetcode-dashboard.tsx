"use client";

import { ArrowUpRight, CalendarDays, Code2, Flame, RefreshCw, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import type { LeetCodeResponse, LeetCodeSnapshot } from "../lib/leetcode";
import styles from "./leetcode-dashboard.module.css";

const interval = 5 * 60 * 1000;
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const syncFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const numberFormat = new Intl.NumberFormat("en");

function useSnapshot() {
  const [snapshot, setSnapshot] = useState<LeetCodeSnapshot | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const request = useRef<AbortController | null>(null);
  const lastAttempt = useRef(0);

  const refresh = useCallback(async (manual = false) => {
    if (document.hidden || request.current || (!manual && Date.now() - lastAttempt.current < 30_000)) return;
    const controller = new AbortController();
    request.current = controller;
    lastAttempt.current = Date.now();
    setBusy(true);
    const timeout = window.setTimeout(() => controller.abort("timeout"), 12_000);
    try {
      const response = await fetch("/api/leetcode", { signal: controller.signal, cache: "no-store" });
      const body: LeetCodeResponse = await response.json();
      if (!response.ok || !body.snapshot) throw new Error("Unavailable");
      setSnapshot(body.snapshot);
      setStale(body.stale);
      setStatus("ready");
    } catch {
      if (controller.signal.reason !== "unmount") {
        setStatus("error");
        setStale(true);
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }, []);

  useEffect(() => {
    const update = () => { void refresh(); };
    update();
    const timer = window.setInterval(update, interval);
    document.addEventListener("visibilitychange", update);
    return () => {
      request.current?.abort("unmount");
      request.current = null;
      lastAttempt.current = 0;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [refresh]);

  return { snapshot, status, busy, stale, refresh };
}

function Solved({ snapshot }: { snapshot: LeetCodeSnapshot }) {
  const target = useRef<HTMLDivElement>(null);
  const animated = useRef(false);
  const [count, setCount] = useState<{ total: number; value: number }>();
  const [shown, setShown] = useState(false);
  const total = snapshot.total;

  useEffect(() => {
    const element = target.current;
    if (!element || animated.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      animated.current = true;
      observer.disconnect();
      setShown(true);
      const start = performance.now();
      function tick(now: number) {
        const progress = Math.min((now - start) / 720, 1);
        setCount(progress === 1 ? undefined : { total, value: Math.round(total * (1 - (1 - progress) ** 3)) });
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [total]);

  const percent = (solved: number) => total ? Math.min(100, solved / total * 100) : 0;
  const ring = snapshot.breakdown.map(({ difficulty, solved }, index, breakdown) => {
    const start = breakdown.slice(0, index).reduce((sum, level) => sum + (level.solved ?? 0), 0);
    return `var(--dsa-${difficulty.toLowerCase()}) ${percent(start)}% ${percent(start + (solved ?? 0))}%`;
  });
  const stop = percent(snapshot.breakdown.reduce((sum, level) => sum + (level.solved ?? 0), 0));
  return <div className={styles.solved} ref={target}>
    <div className={`${styles.ring} ${shown ? styles.ringEnter : ""}`}
      style={{ background: `conic-gradient(${ring.join(", ")}, var(--rule) ${stop}% 100%)` }}>
      <div><strong aria-hidden="true">{numberFormat.format(count?.total === total ? count.value : total)}</strong>
        <span className="sr-only">{total}</span><small>Problems solved</small></div>
    </div>
    <div className={styles.difficulties}>{snapshot.breakdown.map(({ difficulty, solved, available }) =>
      <div key={difficulty} style={{ "--level": `var(--dsa-${difficulty.toLowerCase()})` } as CSSProperties}>
        <p><span>{difficulty}</span><strong>{solved === null ? "—" : numberFormat.format(solved)}{available ? <small> / {numberFormat.format(available)}</small> : null}</strong></p>
        {solved !== null && available ? <progress aria-label={`${difficulty} problems solved`} max={available} value={solved}/> : null}
      </div>)}</div>
  </div>;
}

function Activity({ days }: { days: NonNullable<LeetCodeSnapshot["calendar"]>["days"] }) {
  const [selected, setSelected] = useState(days.length - 1);
  const offset = new Date(days[0].date).getUTCDay();
  const current = days[selected] ?? days.at(-1);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const directions: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    if (!(event.key in directions)) return;
    event.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, index + directions[event.key]));
    setSelected(next);
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus();
  }
  return <div className={styles.panel}>
    <div className={styles.panelHeading}><h3>Submission activity</h3><span>Last 365 days · UTC</span></div>
    <div className={styles.scroll}>
      <div className={styles.calendar}>
        <div aria-hidden="true" className={styles.weekdays}><span>Mon</span><span>Wed</span><span>Fri</span></div>
        <div className={styles.months} aria-hidden="true">{days.map((entry, index) =>
          (entry.date.endsWith("-01") || (index === 0 && Number(entry.date.slice(-2)) < 22)) ?
            <span key={entry.date} style={{ left: `calc(${Math.floor((index + offset) / 7)} * var(--step))` }}>
              {monthFormat.format(new Date(entry.date))}
            </span> : null)}</div>
        <div className={styles.days} aria-label="Submission calendar">
          {Array.from({ length: offset }, (_, index) => <span key={index}/>)}
          {days.map((entry, index) => {
            const label = `${dateFormat.format(new Date(entry.date))} · ${entry.count} ${entry.count === 1 ? "submission" : "submissions"}`;
            const level = entry.count === 0 ? 0 : entry.count <= 2 ? 1 : entry.count <= 5 ? 2 : entry.count <= 9 ? 3 : 4;
            return <button key={entry.date} type="button" data-level={level} data-day={index} title={label}
              aria-label={label} tabIndex={index === selected ? 0 : -1}
              onMouseEnter={() => setSelected(index)} onFocus={() => setSelected(index)}
              onClick={() => setSelected(index)} onKeyDown={event => navigate(event, index)}/>;
          })}
        </div>
      </div>
    </div>
    <div className={styles.calendarFoot}><span aria-live="polite">{current && `${dateFormat.format(new Date(current.date))} · ${current.count} ${current.count === 1 ? "submission" : "submissions"}`}</span>
      <span className={styles.legend} aria-label="Activity intensity from fewer to more">Less {[0, 1, 2, 3, 4].map(level => <i key={level} data-level={level}/>)} More</span></div>
  </div>;
}

export function LeetCodeDashboard() {
  const { snapshot, status, busy, stale, refresh } = useSnapshot();
  const metrics = snapshot ? [
    { label: "Current streak", value: snapshot.calendar?.current, suffix: " days", Icon: Flame },
    { label: "Longest streak", value: snapshot.longestStreak, suffix: " days", Icon: Trophy },
    { label: "Active days", value: snapshot.activeDays, suffix: "", Icon: CalendarDays },
    { label: "Global ranking", value: snapshot.ranking, prefix: "#", suffix: "", Icon: Trophy },
  ].filter(metric => metric.value != null) : [];

  return <section id="problem-solving" className={`section ${styles.section}`} aria-labelledby="dsa-title">
    <div className="container reveal">
      <h2 id="dsa-title">Problem Solving &amp; DSA<span>.</span></h2>
      <p className={styles.subtitle}>Building stronger algorithmic thinking, one problem at a time.</p>
      <div className={styles.dashboard}>
        <div className={styles.profile}>
          <div className={styles.identity}><Code2 size={28} aria-hidden="true"/><div><strong>Aman Prasad Bari</strong><p>LeetCode · @amanpb06 · C++</p></div></div>
          <div className={styles.profileActions}>
            <a href="https://leetcode.com/u/amanpb06/" target="_blank" rel="noreferrer">View LeetCode Profile <ArrowUpRight size={15} aria-hidden="true"/></a>
            <button type="button" aria-label="Refresh LeetCode statistics" title="Refresh statistics" disabled={busy}
              className={styles.refresh} onClick={() => void refresh(true)}><RefreshCw size={16} aria-hidden="true"/></button>
          </div>
        </div>
        <p className={styles.status} role="status"><i data-stale={stale || !snapshot}/>
          {snapshot ? `${stale ? "Cached data" : "Synced"} · ${syncFormat.format(snapshot.syncedAt)} UTC` : status === "loading" ? "Syncing LeetCode statistics…" : "Statistics temporarily unavailable. Use refresh to retry."}
        </p>
        {snapshot ? <>
          <div className={styles.overview}>
            <div className={styles.panel}><h3>Problems solved</h3><Solved snapshot={snapshot}/></div>
            {metrics.length > 0 && <div className={styles.metrics}>{metrics.map(({ label, value, prefix, suffix, Icon }) =>
              <div className={styles.panel} key={label}><Icon size={16} aria-hidden="true"/><p>{label}</p>
                <strong>{prefix}{numberFormat.format(value!)}{suffix && <small>{suffix}</small>}</strong></div>)}</div>}
          </div>
          {snapshot.calendar && <Activity days={snapshot.calendar.days}/>}
          {(snapshot.recent.length > 0 || snapshot.badges.length > 0 || snapshot.languages.length > 0) &&
          <div className={styles.overview}>
            {snapshot.recent.length > 0 && <div className={styles.panel}>
              <h3>Recently accepted</h3><ul className={styles.rows}>{snapshot.recent.map(problem =>
                <li key={problem.titleSlug}><a href={`https://leetcode.com/problems/${problem.titleSlug}/`} target="_blank" rel="noreferrer">{problem.title} <ArrowUpRight size={13} aria-hidden="true"/></a>
                  <time dateTime={new Date(problem.timestamp * 1000).toISOString()}>{dateFormat.format(problem.timestamp * 1000)}</time></li>)}</ul>
            </div>}
            {(snapshot.badges.length > 0 || snapshot.languages.length > 0) && <div className={styles.panel}>
              {snapshot.badges.length > 0 && <><h3>LeetCode badges</h3><ul className={styles.badges}>{snapshot.badges.map((badge, index) =>
                <li key={`${badge.displayName}-${index}`}>{badge.icon && (
                  // The URL is validated server-side, and LeetCode serves badge SVGs directly.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={badge.icon} alt="" width={28} height={28} loading="lazy"/>
                )}<div>{badge.displayName}{badge.creationDate && <time dateTime={badge.creationDate}>{dateFormat.format(new Date(badge.creationDate))}</time>}</div></li>)}</ul></>}
              {snapshot.languages.length > 0 && <><h3>Languages</h3><ul className={styles.languages}>{snapshot.languages.map(language =>
                <li key={language.languageName} data-primary={language.languageName === "C++"}>{language.languageName} <strong>{language.problemsSolved}</strong></li>)}</ul></>}
            </div>}
          </div>}
        </> : <div className={styles.placeholder} aria-hidden="true" data-loading={status === "loading"}><div/><div/><div/></div>}
      </div>
    </div>
  </section>;
}
