"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

// Everything tunable about the expand/collapse interaction lives here.
export const motion = {
  expandMs: 600, // how long a section takes to grow to full screen
  collapseMs: 450, // how long it takes to return to the equal-width grid
  easing: "cubic-bezier(0.77, 0, 0.18, 1)", // width + title slide
  titleMs: 600, // title moving from centered to left-aligned
  contentDelayMs: 250, // wait after expansion starts before lines appear
  contentStaggerMs: 60, // delay added per line
  contentMs: 500, // each line's rise + fade
  contentRisePx: 40, // how far each line travels up as it appears
  hoverExpands: true, // mouse-over opens a section (click always does)
  hoverCollapseDelayMs: 120, // grace period before closing after the mouse leaves
  reopenTravelPx: 24, // after closing, the pointer must move this far before hover reopens
  closedWeight: 1, // flex-grow of closed sections
  openWeight: 1000, // flex-grow of the open section (others go to 0)
};

export type SectionData = Project & { href: string | null };

type Props = {
  projects: SectionData[];
  initialSlug?: string | null;
};

export function Sections({ projects, initialSlug = null }: Props) {
  const [active, setActive] = useState<string | null>(initialSlug);
  const [pinned, setPinned] = useState<boolean>(initialSlug !== null);
  const leaveTimer = useRef<number | null>(null);
  // After a close, ignore hover until the pointer has actually travelled,
  // otherwise the column that lands under it reopens immediately. (Browsers
  // fire synthetic mouse events when layout changes under a still pointer.)
  const pointer = useRef({ x: 0, y: 0 });
  const closedAt = useRef<{ x: number; y: number } | null>(null);

  const clearLeave = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = null;
  };

  const open = useCallback((slug: string, pin: boolean) => {
    clearLeave();
    setActive(slug);
    if (pin) setPinned(true);
  }, []);

  const close = useCallback(() => {
    clearLeave();
    setActive(null);
    setPinned(false);
    closedAt.current = { ...pointer.current };
  }, []);

  const hoverOpen = useCallback(
    (slug: string) => {
      if (!motion.hoverExpands || pinned) return;
      if (closedAt.current) {
        const dx = pointer.current.x - closedAt.current.x;
        const dy = pointer.current.y - closedAt.current.y;
        if (Math.hypot(dx, dy) < motion.reopenTravelPx) return;
        closedAt.current = null;
      }
      open(slug, false);
    },
    [open, pinned],
  );

  // Keep the URL in sync so expanded sections are shareable and reloadable.
  useEffect(() => {
    const target = pinned && active ? `/${active}` : "/";
    if (window.location.pathname !== target) window.history.replaceState(null, "", target);
  }, [active, pinned]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const onLeaveAll = () => {
    if (pinned || !motion.hoverExpands) return;
    clearLeave();
    leaveTimer.current = window.setTimeout(() => setActive(null), motion.hoverCollapseDelayMs);
  };

  const anyOpen = active !== null;

  return (
    <main
      className="flex h-dvh w-full flex-col overflow-hidden md:flex-row"
      onMouseLeave={onLeaveAll}
      onMouseEnter={clearLeave}
    >
      {projects.map((project) => {
        const isOpen = active === project.slug;
        const weight = !anyOpen ? motion.closedWeight : isOpen ? motion.openWeight : 0;
        const duration = isOpen || !anyOpen ? motion.expandMs : motion.collapseMs;
        return (
          <section
            key={project.id}
            data-open={isOpen || undefined}
            className="relative min-h-0 min-w-0 overflow-hidden"
            style={{
              flex: `${weight} 1 0px`,
              backgroundColor: project.bg_color,
              transition: `flex-grow ${duration}ms ${motion.easing}`,
            }}
            onMouseEnter={(e) => {
              pointer.current = { x: e.clientX, y: e.clientY };
              hoverOpen(project.slug);
            }}
            onMouseMove={(e) => {
              pointer.current = { x: e.clientX, y: e.clientY };
              if (!anyOpen) hoverOpen(project.slug);
            }}
            onClick={(e) => {
              // Clicking the open section's background leaves it alone; the
              // title is the toggle. Clicking a closed section opens and pins it.
              if (!isOpen) {
                e.preventDefault();
                open(project.slug, true);
              }
            }}
          >
            <a
              href={`/${project.slug}`}
              className="font-slab absolute top-[23.4vh] z-10 block -translate-y-1/2 whitespace-nowrap leading-none outline-none focus-visible:underline"
              style={{
                color: project.accent_color,
                fontSize: "var(--title-size)",
                left: isOpen ? "max(4.44vw, calc((100vw - 1440px) / 2 + 64px))" : "50%",
                transform: isOpen ? "translate(0, -50%)" : "translate(-50%, -50%)",
                transition: `left ${motion.titleMs}ms ${motion.easing}, transform ${motion.titleMs}ms ${motion.easing}`,
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isOpen && pinned) close();
                else open(project.slug, true);
              }}
              onFocus={() => open(project.slug, false)}
            >
              {project.title}
            </a>

            <div
              className="font-condensed absolute top-[35vh] leading-[1.25]"
              style={{
                left: "max(24.1vw, calc((100vw - 1440px) / 2 + 347px))",
                fontSize: "var(--body-size)",
                pointerEvents: isOpen ? "auto" : "none",
              }}
              aria-hidden={!isOpen}
            >
              {[...project.lines, null].map((line, i) => {
                const delay = isOpen ? motion.contentDelayMs + i * motion.contentStaggerMs : 0;
                const style: React.CSSProperties = {
                  opacity: isOpen ? 1 : 0,
                  transform: isOpen ? "translateY(0)" : `translateY(${motion.contentRisePx}px)`,
                  transition: `opacity ${motion.contentMs}ms ease ${delay}ms, transform ${motion.contentMs}ms ${motion.easing} ${delay}ms`,
                };
                if (line === null) {
                  if (!project.link_label) return null;
                  return (
                    <p key="link" style={{ ...style, color: project.accent_color }}>
                      {project.href ? (
                        <a
                          href={project.href}
                          className="hover:underline"
                          target={project.href.startsWith("/") ? undefined : "_blank"}
                          rel="noreferrer"
                          tabIndex={isOpen ? 0 : -1}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {project.link_label}
                        </a>
                      ) : (
                        <span>{project.link_label}</span>
                      )}
                    </p>
                  );
                }
                return (
                  <p key={i} style={style}>
                    {line}
                  </p>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
