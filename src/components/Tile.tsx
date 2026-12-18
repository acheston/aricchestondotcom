import Link from "next/link";
import type { Project } from "@/lib/types";

export function Tile({ project }: { project: Project }) {
  return (
    <Link
      href={`/${project.slug}`}
      className="group relative block h-[60vw] overflow-hidden md:h-auto"
      style={{ backgroundColor: project.bg_color }}
      aria-label={project.title}
    >
      <span
        className="font-slab absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap leading-none transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
        style={{ color: project.accent_color, fontSize: "var(--title-size)" }}
      >
        {project.title}
      </span>
    </Link>
  );
}

export function EmptyTile({ color }: { color: string }) {
  return <div className="hidden md:block" style={{ backgroundColor: color }} aria-hidden="true" />;
}
