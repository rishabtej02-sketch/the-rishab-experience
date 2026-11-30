"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export type EvidenceItem = { id: string; kind: "image" | "video"; src: string; title: string; caption: string; width: number; height: number; alt?: string; poster?: string };

function Media({ item, active, onEnlarge }: { item: EvidenceItem; active: boolean; onEnlarge: () => void }) {
  const [failed, setFailed] = useState(false);
  return <figure className="carousel-figure">
    <div className="carousel-media">
      {failed ? <div className="media-error"><p>This media could not be loaded.</p><a href={item.src} target="_blank" rel="noopener noreferrer">Open the original file</a></div> : item.kind === "video" && active ?
        <video aria-label={item.title} controls muted playsInline preload="none" poster={item.poster} width={item.width} height={item.height} onError={() => setFailed(true)}><source src={item.src} type="video/mp4" /><a href={item.src}>Open the MP4 walkthrough</a></video> :
        <button className="image-enlarge" tabIndex={active ? 0 : -1} aria-label={`Enlarge ${item.title}`} onClick={onEnlarge}>
          <Image src={item.kind === "video" ? item.poster! : item.src} alt={item.alt ?? "Product walkthrough preview"} width={item.width} height={item.height} unoptimized loading={active ? "eager" : "lazy"} draggable={false} onError={() => setFailed(true)} />
          {active && <span className="enlarge-label">View full size ↗</span>}
        </button>}
    </div>
    <figcaption><h3>{item.title}</h3><p>{item.caption}</p><a className="media-original" href={item.src} target="_blank" rel="noopener noreferrer">Open original {item.kind === "video" ? "video" : "image"} ↗</a></figcaption>
  </figure>;
}

export function EvidenceCarousel({ items }: { items: EvidenceItem[] }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [enlarged, setEnlarged] = useState<EvidenceItem | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gesture = useRef<{ x: number; y: number; horizontal: boolean } | null>(null);
  const suppressClick = useRef(false);
  const moveRef = useRef<(delta: number) => void>(() => {});
  const move = (delta: number) => {
    if (items.length < 2 || busy.current) return;
    root.current?.querySelectorAll("video").forEach(video => video.pause());
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setIndex(current => (current + delta + items.length) % items.length); return; }
    busy.current = true; setDirection(delta);
    timer.current = setTimeout(() => { setIndex(current => (current + delta + items.length) % items.length); setDirection(0); busy.current = false; }, 320);
  };
  useEffect(() => { moveRef.current = move; });
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let distance = 0, last = 0, cooldown = 0;
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || items.length < 2) return;
      event.preventDefault();
      const now = performance.now();
      if (now - last > 180) distance = 0;
      last = now;
      if (now < cooldown) return;
      distance += event.deltaX;
      if (Math.abs(distance) > 45) { moveRef.current(distance > 0 ? 1 : -1); distance = 0; cooldown = now + 480; }
    };
    const hash = () => { if (location.hash === "#case-demo" && items[0]?.kind === "video") { clearTimeout(timer.current); busy.current = false; setDirection(0); setIndex(0); } };
    element.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("hashchange", hash);
    return () => { clearTimeout(timer.current); element.removeEventListener("wheel", wheel); window.removeEventListener("hashchange", hash); };
  }, [items]);
  useEffect(() => { if (enlarged) dialog.current?.showModal(); }, [enlarged]);
  if (!items.length) return null;
  const multiple = items.length > 1;
  const slots = multiple ? [-1, 0, 1] : [0];
  return <div ref={root} className={`evidence-carousel ${multiple ? "is-looping" : "is-single"}`} role="region" aria-roledescription={multiple ? "carousel" : undefined} aria-label="Evidence viewer" onKeyDown={event => {
    if ((event.target as HTMLElement).closest("video, dialog") || !multiple) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); }
  }}>
    <div className="carousel-window" tabIndex={multiple ? 0 : undefined} aria-label={multiple ? "Evidence slides. Use left and right arrow keys." : undefined}
      onPointerDown={event => {
        if (!multiple || busy.current || event.button !== 0 || (event.target as HTMLElement).closest("video,a,button:not(.image-enlarge)")) return;
        gesture.current = { x: event.clientX, y: event.clientY, horizontal: false }; suppressClick.current = false;
      }} onPointerMove={event => {
        const start = gesture.current; if (!start) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (!start.horizontal && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { gesture.current = null; return; }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { start.horizontal = true; event.currentTarget.setPointerCapture(event.pointerId); suppressClick.current = true; track.current?.style.setProperty("--drag", `${Math.max(-160, Math.min(160, dx))}px`); }
      }} onPointerUp={event => {
        const start = gesture.current; gesture.current = null; track.current?.style.setProperty("--drag", "0px");
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        if (start?.horizontal && Math.abs(event.clientX - start.x) > 40) move(event.clientX < start.x ? 1 : -1);
        setTimeout(() => { suppressClick.current = false; }, 0);
      }} onPointerCancel={() => { gesture.current = null; track.current?.style.setProperty("--drag", "0px"); }}
      onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); } }}>
      <div ref={track} className={`carousel-track ${direction ? "is-moving" : ""}`} style={{ transform: `translateX(calc(${multiple ? -(1 + direction) * 100 : 0}% + var(--drag, 0px)))` }}>
        {slots.map(slot => { const real = (index + slot + items.length) % items.length; const item = items[real]; return <div className="carousel-slide" key={slot} aria-hidden={slot !== 0 ? true : undefined} inert={slot !== 0} role="group" aria-roledescription="slide" aria-label={`${real + 1} of ${items.length}`} data-evidence-id={slot === 0 ? item.id : undefined}>
          <Media key={item.id} item={item} active={slot === 0} onEnlarge={() => setEnlarged(item)} />
        </div>; })}
      </div>
    </div>
    {multiple && <div className="carousel-controls"><button aria-label="Previous evidence" onClick={() => move(-1)}>←</button><span aria-live="polite" aria-atomic="true">{String(index + 1).padStart(2,"0")} / {String(items.length).padStart(2,"0")}</span><button aria-label="Next evidence" onClick={() => move(1)}>→</button></div>}
    <dialog ref={dialog} className="evidence-lightbox" aria-label={enlarged?.title ?? "Enlarged evidence"} data-lenis-prevent onClose={() => setEnlarged(null)} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      {enlarged && <div className="lightbox-content"><button autoFocus className="lightbox-close" onClick={() => dialog.current?.close()} aria-label="Close enlarged image">Close ×</button><Image src={enlarged.src} alt={enlarged.alt ?? enlarged.title} width={enlarged.width} height={enlarged.height} unoptimized /><h3>{enlarged.title}</h3><p>{enlarged.caption}</p><a href={enlarged.src} target="_blank" rel="noopener noreferrer">Open original resolution ↗</a></div>}
    </dialog>
  </div>;
}
