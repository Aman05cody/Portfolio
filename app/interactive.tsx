"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Mail, Menu, Pause, Play, X } from "lucide-react";
import { ThemeToggle } from "./theme";
import { profile } from "../lib/portfolio";

const nav = ["Home", "About", "Skills", "Projects", "Education", "Credentials", "Contact"];
export function Navigation() {
  const [active,setActive]=useState("Home");
  const [opened,setOpened]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    let frame=0;
    const update=()=>{
      frame=0;
      document.documentElement.classList.toggle("scrolled",window.scrollY>10);
      const current=nav.filter(item=>(document.getElementById(item.toLowerCase())?.getBoundingClientRect().top ?? Infinity)<window.innerHeight*.4);
      setActive(current.at(-1) || "Home");
    };
    const onScroll=()=>{ if(!frame)frame=requestAnimationFrame(update); };
    update();window.addEventListener("scroll",onScroll,{passive:true});
    const wide=window.matchMedia("(min-width: 901px)");
    const close=()=>{if(wide.matches)setOpened(false);};
    wide.addEventListener("change",close);
    return ()=>{window.removeEventListener("scroll",onScroll);cancelAnimationFrame(frame);wide.removeEventListener("change",close);};
  },[]);
  useEffect(()=>{
    if(!opened)return;
    const esc=(e: KeyboardEvent)=>{if(e.key==="Escape"){setOpened(false);toggle.current?.focus();}};
    const outside=(e: PointerEvent)=>{if(e.target instanceof Element&&!e.target.closest(".site-nav"))setOpened(false);};
    document.addEventListener("keydown",esc);document.addEventListener("pointerdown",outside);
    return ()=>{document.removeEventListener("keydown",esc);document.removeEventListener("pointerdown",outside);};
  },[opened]);
  function handleNavigation(label: string) {
    if (opened) document.getElementById(label.toLowerCase())?.focus({ preventScroll: true });
    setOpened(false);
  }

  return <header className="site-nav"><div className="container nav-inner">
    <a className="brand" href="#home" aria-label="Aman home" onClick={()=>setOpened(false)}><span aria-hidden="true">&lt;</span>aman<span aria-hidden="true"> /&gt;</span></a>
    <nav id="main-nav" className={opened?"nav-links opened":"nav-links"} aria-label="Main navigation">{nav.map(n=><a key={n} href={"#"+n.toLowerCase()} aria-current={active===n?"location":undefined} className={n==="Contact"?"nav-contact":""} onClick={()=>handleNavigation(n)}>{n==="Contact"&&<Mail size={16}/>} {n}</a>)}</nav>
    <div className="nav-controls">
      <ThemeToggle/>
      <button className="menu-toggle icon-button" ref={toggle} type="button" aria-label={opened?"Close menu":"Open menu"} aria-expanded={opened} aria-controls="main-nav" onClick={()=>setOpened(!opened)}>{opened?<X/>:<Menu/>}</button>
    </div>
  </div></header>;
}

const roles = profile.roles;
export function TypeRole() {
  const [role,setRole]=useState(roles[0]);
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    let i=0,chars=roles[0].length,erase=true;
    function next(){
      if(media.matches || document.documentElement.classList.contains("paused") || document.hidden){timer=setTimeout(next,600);return;}
      chars+=erase?-1:1;setRole(roles[i].slice(0,chars));
      if(chars===0){i=(i+1)%roles.length;erase=false;timer=setTimeout(next,220);}
      else if(chars===roles[i].length){erase=true;timer=setTimeout(next,3000);}
      else timer=setTimeout(next,erase?36:73);
    }
    timer=setTimeout(next,3700);
    return ()=>clearTimeout(timer);
  },[]);
  return <div className="typed"><span className="prompt-char" aria-hidden="true">&gt;_</span><span className="sr-only">{roles.join(", ")}</span><span aria-hidden="true">{role}<span className="caret"/></span></div>;
}

export function MotionControls() {
  const [paused,setPaused]=useState(false);
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>{setPaused(media.matches);document.documentElement.classList.toggle("paused",media.matches);};
    sync();media.addEventListener("change",sync);return ()=>media.removeEventListener("change",sync);
  },[]);
  return <button type="button" className="motion-control" aria-label={paused?"Play animation":"Pause animation"} title={paused?"Play animation":"Pause animation"} onClick={()=>{setPaused(!paused);document.documentElement.classList.toggle("paused",!paused);}}>{paused?<Play size={13}/>:<Pause size={13}/>}</button>;
}

export function Effects() {
  const cursor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(records => {
      for (const record of records) {
        if (!record.isIntersecting) continue;
        record.target.classList.add("revealed");
        observer.unobserve(record.target);
      }
    }, { threshold: .02 });
    document.querySelectorAll(".reveal").forEach(element => {
      if (element.getBoundingClientRect().top > innerHeight) {
        element.classList.add("observe");
        observer.observe(element);
      } else {
        element.classList.add("revealed");
      }
    });

    const finePointer = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const lastPosition = { x: 0, y: 0 };
    let active: HTMLElement | null = null;
    let frame = 0;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      cursor.current?.classList.remove("cursor-visible");
      active?.removeAttribute("data-pointing");
      active = null;
    }

    function paint() {
      frame = 0;
      const { x, y } = lastPosition;
      const pointer = cursor.current;
      if (pointer) {
        pointer.style.setProperty("--cursor-x", x + "px");
        pointer.style.setProperty("--cursor-y", y + "px");
        pointer.classList.add("cursor-visible");
      }
      if (!active) return;
      const box = active.getBoundingClientRect();
      const across = Math.max(0, Math.min(1, (x - box.left) / box.width));
      const down = Math.max(0, Math.min(1, (y - box.top) / box.height));
      active.style.setProperty("--mx", across * 100 + "%");
      active.style.setProperty("--my", down * 100 + "%");
      active.style.setProperty("--rx", (0.5 - down) * 6 + "deg");
      active.style.setProperty("--ry", (across - 0.5) * 6 + "deg");
      active.style.setProperty("--push-x", (across - 0.5) * 18 + "px");
      active.style.setProperty("--push-y", (down - 0.5) * 14 + "px");
    }

    function move(event: PointerEvent) {
      if (!finePointer.matches || event.pointerType === "touch" || document.documentElement.classList.contains("paused")) return;
      lastPosition.x = event.clientX;
      lastPosition.y = event.clientY;
      const element = event.target instanceof Element ?
        event.target.closest<HTMLElement>("[data-interaction]") : null;
      if (element !== active) {
        active?.removeAttribute("data-pointing");
        active = element;
        active?.setAttribute("data-pointing", "");
      }
      if (!frame) frame = requestAnimationFrame(paint);
    }

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    finePointer.addEventListener("change", reset);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reset();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      finePointer.removeEventListener("change", reset);
    };
  }, []);

  return <div ref={cursor} className="cursor-glow" aria-hidden="true"><i/><i/></div>;
}

export function CopyEmail() {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return <>
    <button type="button" onClick={copyEmail}>{status === "copied" ? <Check/> : <Copy/>} {status === "copied" ? "Copied" : "Copy Email"}</button>
    <span className="sr-only" role="status">{status === "copied" && "Email address copied."}</span>
    {status === "error" && <small className="copy-error" role="status">Copy this address: {profile.email}</small>}
  </>;
}
