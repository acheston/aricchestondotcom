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
  squeezeNeighbors: true, // the grid compresses around the opening tile instead of being covered
  maxColumns: 3, // columns on wide screens; extra sections wrap to new rows
  mobileBreakpointPx: 768, // below this the sections stack in one column
  titleTopRatio: 240 / 512, // title baseline position inside a closed cell (from the Figma)
  openTitleTopVh: 23.4, // title position when open, 240px of a 1024px frame
  closeSizeRatio: 0.3, // close X height as a fraction of the title size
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
  // `expanded` is the intent; `revealed` is what the CSS sees. It lags one
  // frame behind on open so the panel has a clipped starting state.
  const [revealed, setRevealed] = useState<boolean>(initialSlug !== null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const stageRef = useRef<HTMLDivElement>(null);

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
    setActive(slug);
    setExpanded(true);
  }, []);

  // Arm the reveal one frame after the panel mounts so the clipped starting
  // state is committed before the transition begins.
  useLayoutEffect(() => {
    if (!expanded || !active) return;
    void stageRef.current?.offsetWidth;
    const id = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(id);
  }, [expanded, active]);

  const close = useCallback(() => {
    clearTimer(leaveTimer);
    setPinned(false);
    closedAt.current = { ...pointer.current };
    setExpanded(false);
    setRevealed(false);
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

  // Closed-grid geometry, computed rather than measured so it stays valid
  // while the grid is mid-animation and after a resize.
  const activeIndex = active ? projects.findIndex((p) => p.slug === active) : -1;
  const closedW = vp.w / cols;
  const closedH = vp.h / rows;
  const cellRect = (index: number): Rect => ({
    left: (index % cols) * closedW,
    top: Math.floor(index / cols) * closedH,
    width: closedW,
    height: closedH,
  });
  const rect: Rect | null = activeIndex >= 0 && vp.w > 0 ? cellRect(activeIndex) : null;
  const r = rect ?? { top: 0, left: 0, width: vp.w, height: vp.h };
  const geo = {
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    halfW: Math.max(1, r.width / 2),
    halfH: Math.max(1, r.height / 2),
  };
  const scaleMax = Math.max(
    1,
    geo.cx / geo.halfW,
    (vp.w - geo.cx) / geo.halfW,
    geo.cy / geo.halfH,
    (vp.h - geo.cy) / geo.halfH,
  );
  const stageVars = {
    "--reveal": revealed ? 1 : 0,
    "--s": `calc(1 + ${scaleMax - 1} * var(--reveal))`,
    "--inv": "calc(1 - var(--reveal))",
  } as React.CSSProperties;
  const duration = revealed ? motion.expandMs : motion.collapseMs;

  // While a tile opens, the grid's own tracks follow the panel's edges: the
  // active column and row grow with it and the others compress, so the
  // neighbours are squeezed aside rather than covered and nothing shows
  // through. Track sizes always sum to the viewport.
  const tracks = (() => {
    if (activeIndex < 0 || !motion.squeezeNeighbors || !rect) {
      return { columns: `repeat(${cols}, minmax(0, 1fr))`, rows: `repeat(${rows}, minmax(0, 1fr))` };
    }
    const axis = (count: number, at: number, center: number, half: number, size: number) => {
      const before = `max(0px, calc(${center}px - ${half}px * var(--s)))`;
      const after = `max(0px, calc(${size - center}px - ${half}px * var(--s)))`;
      return Array.from({ length: count }, (_, k) => {
        if (k < at) return `calc(${before} / ${at})`;
        if (k > at) return `calc(${after} / ${count - 1 - at})`;
        return `calc(${size}px - ${before} - ${after})`;
      }).join(" ");
    };
    return {
      columns: axis(cols, activeIndex % cols, geo.cx, geo.halfW, vp.w),
      rows: axis(rows, Math.floor(activeIndex / cols), geo.cy, geo.halfH, vp.h),
    };
  })();

  // Closed cells center their title. While a tile opens, each neighbour's
  // title is anchored to the edge nearest the opening tile, so it rides along
  // as the cell is pushed instead of sliding around inside it.
  const cellTitleStyle = (index: number): React.CSSProperties => {
    if (activeIndex < 0 || !rect) {
      return { left: "50%", top: `${motion.titleTopRatio * 100}%`, transform: "translate(-50%, -50%)" };
    }
    const dx = Math.sign((index % cols) - (activeIndex % cols));
    const dy = Math.sign(Math.floor(index / cols) - Math.floor(activeIndex / cols));
    const style: React.CSSProperties = {};
    let tx = "-50%";
    if (dx < 0) {
      style.right = closedW / 2;
      tx = "50%";
    } else if (dx > 0) style.left = closedW / 2;
    else style.left = "50%";
    let ty = "-50%";
    if (dy < 0) {
      style.bottom = closedH * (1 - motion.titleTopRatio);
      ty = "50%";
    } else style.top = closedH * motion.titleTopRatio;
    style.transform = `translate(${tx}, ${ty})`;
    return style;
  };

  return (
    <div
      ref={stageRef}
      className="relative"
      style={{ ...stageVars, transition: `--reveal ${duration}ms ${motion.easing}` }}
    >
      <main
        className="grid h-dvh w-full overflow-hidden"
        style={{ gridTemplateColumns: tracks.columns, gridTemplateRows: tracks.rows }}
        onMouseLeave={onLeaveAll}
        onMouseEnter={() => clearTimer(leaveTimer)}
      >
        {projects.map((project, index) => (
          <section
            key={project.id}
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
              className="font-slab absolute block whitespace-nowrap leading-none outline-none focus-visible:underline"
              style={{ ...cellTitleStyle(index), color: project.accent_color, fontSize: "var(--title-size)" }}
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
          expanded={revealed}
          pinned={pinned}
          rect={rect}
          viewport={vp}
          onTitleClick={() => (pinned ? close() : setPinned(true))}
          onClose={close}
          onLeave={onLeaveAll}
          onEnter={() => clearTimer(leaveTimer)}
        />
      )}
    </div>
  );
}

type PanelProps = {
  project: SectionData;
  expanded: boolean;
  pinned: boolean;
  rect: Rect | null;
  viewport: { w: number; h: number };
  onTitleClick: () => void;
  onClose: () => void;
  onLeave: () => void;
  onEnter: () => void;
};

// A fixed, full-screen layer laid out in its open state and revealed with a
// clip-path that starts as the cell's rectangle. The grid never moves.
function Panel({ project, expanded, pinned, rect, viewport, onTitleClick, onClose, onLeave, onEnter }: PanelProps) {
  const r = rect ?? { top: 0, left: 0, width: viewport.w, height: viewport.h };
  const ease = motion.easing;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const halfW = Math.max(1, r.width / 2);
  const halfH = Math.max(1, r.height / 2);
  // --reveal, --s and --inv are inherited from the stage, which transitions them.
  const clip =
    motion.growth === "center"
      ? `inset(max(0px, calc(${cy}px - ${halfH}px * var(--s))) max(0px, calc(${viewport.w - cx}px - ${halfW}px * var(--s))) max(0px, calc(${viewport.h - cy}px - ${halfH}px * var(--s))) max(0px, calc(${cx}px - ${halfW}px * var(--s))))`
      : `inset(calc(${r.top}px * var(--inv)) calc(${Math.max(0, viewport.w - r.left - r.width)}px * var(--inv)) calc(${Math.max(0, viewport.h - r.top - r.height)}px * var(--inv)) calc(${r.left}px * var(--inv)))`;

  return (
    <div
      className="fixed inset-0 z-20 overflow-hidden"
      style={{
        backgroundColor: project.bg_color,
        clipPath: clip,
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

      <button
        type="button"
        aria-label="Close"
        className="absolute block cursor-pointer outline-none focus-visible:opacity-70"
        style={{
          top: `${motion.openTitleTopVh}vh`,
          right: openTitleLeft,
          width: `calc(var(--title-size) * ${motion.closeSizeRatio})`,
          height: `calc(var(--title-size) * ${motion.closeSizeRatio})`,
          color: project.accent_color,
          opacity: expanded ? 1 : 0,
          transform: expanded ? "translateY(-50%) rotate(0deg)" : "translateY(-50%) rotate(-90deg)",
          transition: `opacity ${expanded ? motion.contentMs : 200}ms ease ${expanded ? motion.contentDelayMs : 0}ms, transform ${motion.contentMs}ms ${ease} ${expanded ? motion.contentDelayMs : 0}ms`,
        }}
        tabIndex={expanded ? 0 : -1}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden="true">
          <path d="M14 14 L86 86 M86 14 L14 86" stroke="currentColor" strokeWidth="20" strokeLinecap="square" fill="none" />
        </svg>
      </button>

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
