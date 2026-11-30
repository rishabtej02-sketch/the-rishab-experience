"use client";
import { useEffect, useRef, useState } from "react";

export type SectionLink = { id: string; label: string };
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState(sections[0].id);
  const locked = useRef(false);
  const release = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    let raf = 0;
    let hashFrame = 0;
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const update = () => {
      raf = 0;
      const header = document.querySelector(".site-header")!.getBoundingClientRect().height;
      nav.current!.style.top = `${header}px`;
      document.documentElement.style.setProperty("--case-offset", `${header + nav.current!.offsetHeight + 20}px`);
      if (locked.current) return;
      const line = header + nav.current!.offsetHeight + 30;
      let current = sections[0].id;
      sections.forEach(({ id }) => { if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line) current = id; });
      setActive(current);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const hash = () => {
      const id = location.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (target && (sections.some(section => section.id === id) || id === "case-demo")) {
        clearTimeout(release.current);
        locked.current = false;
        cancelAnimationFrame(hashFrame);
        hashFrame = requestAnimationFrame(() => { update(); target.scrollIntoView({ behavior: "instant" }); schedule(); });
      }
    };
    update();
    const initial = requestAnimationFrame(hash);
    const observer = new ResizeObserver(schedule);
    observer.observe(nav.current!);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", hash);
    window.addEventListener("popstate", hash);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(hashFrame); cancelAnimationFrame(initial); clearTimeout(release.current); history.scrollRestoration = previousRestoration; window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("hashchange", hash); window.removeEventListener("popstate", hash); document.documentElement.style.removeProperty("--case-offset"); };
  }, [sections]);
  useEffect(() => {
    const strip = nav.current!, link = strip.querySelector<HTMLElement>(`[href="#${active}"]`);
    if (link) {
      const bounds = link.getBoundingClientRect(), frame = strip.getBoundingClientRect();
      if (bounds.left < frame.left + 12 || bounds.right > frame.right - 12) strip.scrollTo({ left: link.offsetLeft - strip.clientWidth / 2 + link.clientWidth / 2, behavior: "instant" });
    }
  }, [active]);
  return <nav ref={nav} className="section-nav" aria-label="Case study sections" data-lenis-prevent>
    {sections.map(({ id, label }) => <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      locked.current = true; setActive(id);
      history.pushState(null, "", `#${id}`);
      const header = document.querySelector(".site-header")!.getBoundingClientRect().height;
      document.documentElement.style.setProperty("--case-offset", `${header + nav.current!.offsetHeight + 20}px`);
      const target = document.getElementById(id)!;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      clearTimeout(release.current);
      release.current = setTimeout(() => { locked.current = false; window.dispatchEvent(new Event("scroll")); }, 850);
    }}>{label}</a>)}
  </nav>;
}
