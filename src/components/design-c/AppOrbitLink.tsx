"use client";

import { useRef, type ReactNode } from "react";
import { Link } from "@/i18n/routing";
import styles from "./design-c.module.css";

const LAP_DURATION = 40_000;

export default function AppOrbitLink({ label, children }: { label: string; children: ReactNode }) {
  const motion = useRef<Animation | null>(null);

  function rotate(link: HTMLAnchorElement, hovering: boolean) {
    // 先取当前进度，回程中再次移入也能从原处继续。
    const start = parseFloat(getComputedStyle(link).getPropertyValue("--mc-orbit-progress")) % 100;
    motion.current?.cancel();
    if (
      !Number.isFinite(start) ||
      !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches
    )
      return;

    // 0% 和 100% 是同一个起点，移出时沿较短的方向归位。
    const end = hovering ? start + 100 : start > 50 ? 100 : 0;
    motion.current = link.animate(
      [{ "--mc-orbit-progress": `${start}%` }, { "--mc-orbit-progress": `${end}%` }],
      {
        duration: hovering ? LAP_DURATION : (Math.abs(end - start) / 100) * (LAP_DURATION / 1.5),
        iterations: hovering ? Infinity : 1,
        easing: hovering ? "linear" : "cubic-bezier(0.35, 0.4, 0.8, 1)",
      }
    );
  }

  return (
    <Link
      href="/projects"
      className={styles.artwork}
      aria-label={label}
      onMouseEnter={event => rotate(event.currentTarget, true)}
      onMouseLeave={event => rotate(event.currentTarget, false)}
    >
      {children}
    </Link>
  );
}
