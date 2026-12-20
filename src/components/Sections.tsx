"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Project } from "@/lib/types";

// Everything tunable about the open/close interaction lives here.
export const motion = {
  expandMs: 650, // clip-path growing from the cell to the full viewport
  collapseMs: 500, // clip-path shrinking back into the cell
  easing: "cubic-bezier(0.77, 0, 0.18, 1)", // reveal + title slide
  titleMs: 650, // title travelling from cell-centered to left-aligned
  contentDelayMs: 250, // wait after the reveal starts before lines appear
  contentStaggerMs: 60, // delay added per line
  contentMs: 500, // each line's rise + fade
  contentRisePx: 40, // how far each line travels up as it appears
  hoverExpands: true, // mouse-over opens a section (click always does)
  hoverCollapseDelayMs: 120, // grace period before closing after the mouse leaves the window
  reopenTravelPx: 24, // after closing, the pointer must move this far before hover reopens
  // "center": the cell scales uniformly about its own center and the viewport
  // edges clamp it, so a corner cell grows from its corner, a full-height
  // column grows sideways, and a surrounded cell grows in every direction.
  // "edges": each edge travels to the viewport edge in the same time (a wipe).
  growth: "center" as "center" | "edges",
  maxColumns: 3, // columns on wide screens; extra sections wrap to new rows
  mobileBreakpointPx: 768, // below this the sections stack in one column
  titleTopRatio: 240 / 512, // title baseline position inside a closed cell (from the Figma)
  openTitleTopVh: 23.4, // title position when open, 240px of a 1024px frame
};

export type SectionData = Project & { href: string | null };

type Props = { projects: SectionData[]; initialSlug?: string | null };
type Rect = { top: number; left: number; width: number; height: number };

const desktopQuery = `(min-width: ${motion.mobileBreakpointPx}px)`;
function subscribeDesktop(cb: () => void) {
  const mq = window.matchMedia(desktopQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const useIsDesktop = () =>
  useSyncExternalStore(subscribeDesktop, () => window.matchMedia(desktopQuery).matches, () => true);

const openTitleLeft = "max(4.44vw, calc((100vw - 1440px) / 2 + 64px))";
const openBodyLeft = "max(24.1vw, calc((100vw - 1440px) / 2 + 347px))";

export function Sections({ projects, initialSlug = null }: Props) {
  // `active` is the section the panel shows; `expanded` drives the reveal.
  // Keeping them separate lets the panel keep its content while it closes.
  const [active, setActive] = useState<string | null>(initialSlug);
  const [expanded, setExpanded] = useState<boolean>(initialSlug !== null);
  const [pinned, setPinned] = useState<boolean>(initialSlug !== null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });

  const cellRefs = useRef(new Map<string, HTMLElement>());
  const activeRef = useRef<string | null>(initialSlug);
  const leaveTimer = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const closedAt = useRef<{ x: number; y: number } | null>(null);

  const clearTimer = (ref: React.RefObject<number | null>) => {
    if (ref.current) window.clearTimeout(ref.current);
    ref.current = null;
  };

  useEffect(() => {
    const measure = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const measureCell = (slug: string): Rect | null => {
    const el = cellRefs.current.get(slug);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, width: r.width, height: r.height };
  };

  const open = useCallback((slug: string, pin: boolean) => {
    clearTimer(leaveTimer);
    clearTimer(hideTimer);
    if (pin) setPinned(true);
    if (activeRef.current === slug) {
      setExpanded(true);
      return;
    }
    // The panel mounts clipped to the cell and arms itself a frame later, so
    // the transition has a starting state to animate from.
    activeRef.current = slug;
    setRect(measureCell(slug));
    setActive(slug);
    setExpanded(true);
  }, []);

  const close = useCallback(() => {
    clearTimer(leaveTimer);
    setPinned(false);
    closedAt.current = { ...pointer.current };
    if (activeRef.current) setRect(measureCell(activeRef.current));
    setExpanded(false);
    hideTimer.current = window.setTimeout(() => {
      activeRef.current = null;
      setActive(null);
    }, motion.collapseMs);
  }, []);

  // Sections opened by hover close when the pointer leaves the window.
  const onLeaveAll = () => {
    if (pinned || !motion.hoverExpands) return;
    clearTimer(leaveTimer);
    leaveTimer.current = window.setTimeout(close, motion.hoverCollapseDelayMs);
  };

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
    const onMove = (e: MouseEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousemove", onMove, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousemove", onMove, { capture: true });
    };
  }, [close]);

  const isDesktop = useIsDesktop();
  const cols = isDesktop ? Math.min(motion.maxColumns, Math.max(1, projects.length)) : 1;
  const rows = Math.max(1, Math.ceil(projects.length / cols));
  const fillerCount = rows * cols - projects.length;
  const fillers = Array.from({ length: fillerCount }, (_, i) => {
    const index = projects.length + i;
    return projects[index - cols]?.bg_color ?? projects[index % cols]?.bg_color ?? "#ffffff";
  });

  const panelProject = active ? projects.find((p) => p.slug === active) ?? null : null;

  return (
    <>
      <main
        className="grid h-dvh w-full overflow-hidden"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
        onMouseLeave={onLeaveAll}
        onMouseEnter={() => clearTimer(leaveTimer)}
      >
        {projects.map((project) => (
          <section
            key={project.id}
            ref={(el) => {
              if (el) cellRefs.current.set(project.slug, el);
              else cellRefs.current.delete(project.slug);
            }}
            className="relative min-h-0 min-w-0 overflow-hidden"
            style={{ backgroundColor: project.bg_color }}
            onMouseEnter={(e) => {
              pointer.current = { x: e.clientX, y: e.clientY };
              hoverOpen(project.slug);
            }}
            onMouseMove={() => {
              if (!active) hoverOpen(project.slug);
            }}
            onClick={() => open(project.slug, true)}
          >
            <a
              href={`/${project.slug}`}
              className="font-slab absolute left-1/2 block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap leading-none outline-none focus-visible:underline"
              style={{ top: `${motion.titleTopRatio * 100}%`, color: project.accent_color, fontSize: "var(--title-size)" }}
              onClick={(e) => e.preventDefault()}
              onFocus={() => open(project.slug, false)}
            >
              {project.title}
            </a>
          </section>
        ))}
        {fillers.map((color, i) => (
          <div key={`filler-${i}`} aria-hidden="true" style={{ backgroundColor: color }} />
        ))}
      </main>

      {panelProject && (
        <Panel
          project={panelProject}
          expanded={expanded}
          pinned={pinned}
          rect={rect}
          viewport={vp}
          onTitleClick={() => (pinned ? close() : setPinned(true))}
          onLeave={onLeaveAll}
          onEnter={() => clearTimer(leaveTimer)}
        />
      )}
    </>
  );
}

type PanelProps = {
  project: SectionData;
  expanded: boolean;
  pinned: boolean;
  rect: Rect | null;
  viewport: { w: number; h: number };
  onTitleClick: () => void;
  onLeave: () => void;
  onEnter: () => void;
};

// A fixed, full-screen layer laid out in its open state and revealed with a
// clip-path that starts as the cell's rectangle. The grid never moves.
function Panel({ project, expanded: wantExpanded, pinned, rect, viewport, onTitleClick, onLeave, onEnter }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Render one frame in the clipped state before expanding; otherwise the
  // browser has no starting value and the reveal snaps. A deep link (no
  // rect) starts open.
  const [armed, setArmed] = useState(rect === null);
  useLayoutEffect(() => {
    if (armed) return;
    void ref.current?.offsetWidth; // force style computation of the clipped state
    const id = requestAnimationFrame(() => setArmed(true));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const expanded = wantExpanded && armed;

  const r = rect ?? { top: 0, left: 0, width: viewport.w, height: viewport.h };
  const duration = expanded ? motion.expandMs : motion.collapseMs;
  const ease = motion.easing;

  // The reveal is driven by one registered custom property (--reveal, 0..1,
  // see globals.css) that CSS transitions; the clip-path is derived from it.
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const halfW = Math.max(1, r.width / 2);
  const halfH = Math.max(1, r.height / 2);
  const scaleMax = Math.max(1, cx / halfW, (viewport.w - cx) / halfW, cy / halfH, (viewport.h - cy) / halfH);
  const clip =
    motion.growth === "center"
      ? `inset(max(0px, calc(${cy}px - ${halfH}px * var(--s))) max(0px, calc(${viewport.w - cx}px - ${halfW}px * var(--s))) max(0px, calc(${viewport.h - cy}px - ${halfH}px * var(--s))) max(0px, calc(${cx}px - ${halfW}px * var(--s))))`
      : `inset(calc(${r.top}px * var(--inv)) calc(${Math.max(0, viewport.w - r.left - r.width)}px * var(--inv)) calc(${Math.max(0, viewport.h - r.top - r.height)}px * var(--inv)) calc(${r.left}px * var(--inv)))`;
  const panelVars = {
    "--reveal": expanded ? 1 : 0,
    "--s": `calc(1 + ${scaleMax - 1} * var(--reveal))`,
    "--inv": "calc(1 - var(--reveal))",
  } as React.CSSProperties;

  return (
    <div
      ref={ref}
      className="fixed inset-0 z-20 overflow-hidden"
      style={{
        ...panelVars,
        backgroundColor: project.bg_color,
        clipPath: clip,
        transition: `--reveal ${duration}ms ${ease}`,
        pointerEvents: expanded ? "auto" : "none",
      }}
      onMouseLeave={onLeave}
      onMouseEnter={onEnter}
      role="dialog"
      aria-label={project.title}
    >
      <a
        href={`/${project.slug}`}
        className="font-slab absolute block whitespace-nowrap leading-none outline-none focus-visible:underline"
        style={{
          color: project.accent_color,
          fontSize: "var(--title-size)",
          top: expanded ? `${motion.openTitleTopVh}vh` : `${r.top + r.height * motion.titleTopRatio}px`,
          left: expanded ? openTitleLeft : `${r.left + r.width / 2}px`,
          transform: expanded ? "translate(0, -50%)" : "translate(-50%, -50%)",
          transition: `top ${motion.titleMs}ms ${ease}, left ${motion.titleMs}ms ${ease}, transform ${motion.titleMs}ms ${ease}`,
        }}
        onClick={(e) => {
          e.preventDefault();
          onTitleClick();
        }}
        title={pinned ? "Close" : "Keep open"}
      >
        {project.title}
      </a>

      <div
        className="font-condensed absolute top-[35vh] leading-[1.25]"
        style={{ left: openBodyLeft, fontSize: "var(--body-size)" }}
      >
        {[...project.lines, null].map((line, i) => {
          const delay = expanded ? motion.contentDelayMs + i * motion.contentStaggerMs : 0;
          const style: React.CSSProperties = {
            opacity: expanded ? 1 : 0,
            transform: expanded ? "translateY(0)" : `translateY(${motion.contentRisePx}px)`,
            transition: `opacity ${expanded ? motion.contentMs : 200}ms ease ${delay}ms, transform ${motion.contentMs}ms ${ease} ${delay}ms`,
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
                    tabIndex={expanded ? 0 : -1}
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
    </div>
  );
}
