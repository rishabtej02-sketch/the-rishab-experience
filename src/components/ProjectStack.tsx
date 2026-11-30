"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/data/portfolio";
import { ProjectCard } from "./ProjectCard";

export function ProjectStack({ projects }: { projects: Project[] }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => {
    const element = root.current!, frame = stage.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const cards = Array.from(frame.querySelectorAll<HTMLElement>(".stack-card"));
      const height = Math.max(...cards.map(card => card.querySelector(".project-link")!.getBoundingClientRect().height + 16));
      const top = document.querySelector(".site-header")!.getBoundingClientRect().height + 12;
      const enabled = !motion.matches && height + top + 65 <= window.innerHeight;
      setEnhanced(enabled);
      element.style.setProperty("--stack-top", `${top}px`);
      element.style.setProperty("--stage-height", `${height}px`);
      const step = Math.max(300, height * .95);
      element.style.setProperty("--stack-travel", `${(projects.length - 1) * step}px`);
      const progress = Math.max(0, Math.min(projects.length - 1, (top - element.getBoundingClientRect().top) / step));
      // Browsers round scroll positions to physical pixels, including at zoom.
      const index = Math.min(projects.length - 1, Math.floor(progress + .005));
      setActive(index);
      cards.forEach((card, i) => {
        const reveal = Math.max(0, Math.min(1, (progress - i + .8) / .8));
        card.style.transform = enabled ? `translateY(${i <= index ? 0 : (1 - reveal) * 100}%)` : "none";
        card.inert = enabled && i !== index;
        if (enabled && i !== index) card.setAttribute("aria-hidden", "true");
        else card.removeAttribute("aria-hidden");
      });
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    Array.from(frame.querySelectorAll(".project-card")).forEach(card => observer.observe(card));
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); motion.removeEventListener("change", schedule); };
  }, [projects.length]);
  const jump = (index: number) => {
    const element = root.current!;
    const top = parseFloat(element.style.getPropertyValue("--stack-top"));
    const travel = parseFloat(element.style.getPropertyValue("--stack-travel"));
    window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - top + index * travel / (projects.length - 1), behavior: "instant" });
  };
  return <div ref={root} className={`project-stack ${enhanced ? "is-enhanced" : ""}`}>
    <div className="stack-sticky">
      <div className="stack-stage" ref={stage}>
        {projects.map((project, index) => <div className="stack-card" key={project.slug} style={{ zIndex: index + 1 }}><ProjectCard project={project} index={index} stacked /></div>)}
      </div>
      {enhanced && <div className="stack-controls" aria-label="Select a project">
        <button onClick={() => jump(Math.max(0, active - 1))} disabled={active === 0} aria-label="Previous project">←</button>
        <span>{String(active + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
        <button onClick={() => jump(Math.min(projects.length - 1, active + 1))} disabled={active === projects.length - 1} aria-label="Next project">→</button>
      </div>}
    </div>
  </div>;
}
