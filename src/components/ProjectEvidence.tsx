import { EvidenceCarousel, type EvidenceItem } from "./EvidenceCarousel";
import type { Project } from "@/data/portfolio";

export function ProjectEvidence({
  images,
  links,
  video,
}: NonNullable<Project["evidence"]>) {
  const items: EvidenceItem[] = [
    ...(video ? [{ id: video.src, kind: "video" as const, ...video, title: "Product walkthrough", caption: video.description }] : []),
    ...(images ?? []).map(image => ({ id: image.src, kind: "image" as const, ...image })),
  ];
  return (
    <section
      id="case-evidence"
      tabIndex={-1}
      className="case-evidence section-pad"
      aria-labelledby="case-evidence-title"
    >
      <h2 id="case-evidence-title">Work samples &amp; evidence</h2>
      <div id={video ? "case-demo" : undefined}><EvidenceCarousel items={items} /></div>
      {links?.length ? (
        <ul className="evidence-links">
          {links.map(({ href, label, detail }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer">
                {label} <span aria-hidden="true">↗</span>
              </a>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
