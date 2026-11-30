"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function ContextualSection({ title, artwork, children }: { title: string; artwork: string[]; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const section = root.current!;
    const rows = Array.from(section.querySelectorAll<HTMLElement>("[data-context]"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const header = document.querySelector(".site-header")!.getBoundingClientRect().height;
      section.style.setProperty("--context-top", `${header + 12}px`);
      const line = window.innerWidth <= 700 ? header + panel.current!.getBoundingClientRect().height + 36 : Math.max(header + 80, window.innerHeight * .37);
      let current = 0;
      rows.forEach((row, i) => { if (row.getBoundingClientRect().top <= line) current = i; });
      setActive(current);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const focus = (event: FocusEvent) => { const index = rows.findIndex(row => row.contains(event.target as Node)); if (index >= 0) setActive(index); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    section.addEventListener("focusin", focus);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); section.removeEventListener("focusin", focus); };
  }, []);
  return <section className="profile-section contextual-section" ref={root}>
    <div className="context-rail" ref={panel}>
      <h2>{title}</h2>
      <div className="context-art" data-active-art={artwork[active]} aria-hidden="true">
        {artwork.map((name, i) => <Image unoptimized key={`${name}-${i}`} src={`/art/context/${name}.webp`} alt="" width={768} height={512} loading={i < 2 ? "eager" : "lazy"} className={i === active ? "is-active" : ""} />)}
      </div>
    </div>
    <div className="context-entries">{children}</div>
  </section>;
}
