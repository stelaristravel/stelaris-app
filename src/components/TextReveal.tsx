"use client";
// Luxury text reveal (APP_HANDOFF §5.3, adapted from the landing's TextReveal): a soft blur into focus with a
// small rise, ease-lux. Two modes:
// - mount: page titles and lead lines; plays every time the screen opens (each page or section change).
// - scroll: section headings; plays once when the heading scrolls into view, or right away if it is already
//   on screen when the page opens.
// The text renders fully visible on the server; only the client hides it ("ready") just before it plays, and
// only when it is below the fold. Reduced motion: titles fade, section headings stay still (globals.css).
import { cloneElement, isValidElement, useLayoutEffect, useRef, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tag = "h1" | "h2" | "h3" | "p" | "span" | "div";
const MAX_WORD_INDEX = 14; // long titles never feel sluggish

export function TextReveal({
  children,
  as: As = "div",
  variant = "words",
  mode = "mount",
  delay = 0,
  stagger = 44,
  duration,
  className,
  ...rest
}: {
  children: ReactNode;
  as?: Tag;
  /** words: each word glides in, staggered; block: the whole line at once (use it for truncated lines). */
  variant?: "words" | "block";
  mode?: "mount" | "scroll";
  delay?: number;
  stagger?: number;
  duration?: number;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (mode === "mount") {
      el.dataset.tx = "play";
      return;
    }
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const laidOut = rect.height > 0;
    // Already on screen when the page opens: play now, before the first paint, so it never flashes.
    // Cleanups reset the state: the router keeps visited pages mounted but hidden (cacheComponents), so the
    // effect runs again when a page comes back, and each visit decides afresh what plays now or on scroll.
    if (laidOut && rect.top < window.innerHeight * 0.92) {
      el.dataset.tx = "play";
      return () => {
        delete el.dataset.tx;
      };
    }
    // Below the fold (or the page is still hidden while the app boots): wait until it comes into view.
    el.dataset.tx = "ready";
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        raf = requestAnimationFrame(() => {
          el.dataset.tx = "play";
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      delete el.dataset.tx;
    };
  }, [mode]);

  const style = {
    "--tx-delay": `${delay}ms`,
    "--tx-stagger": `${stagger}ms`,
    "--tx-dur": `${duration ?? (variant === "words" ? 650 : 620)}ms`,
  } as CSSProperties;

  return (
    <As ref={ref as never} className={cn(variant === "block" && "tx-block", className)} style={style} {...rest}>
      {variant === "words" ? splitToWords(children, { value: 0 }) : children}
    </As>
  );
}

function splitToWords(node: ReactNode, counter: { value: number }): ReactNode {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
      .split(/(\s+)/)
      .map((part, i) => {
        if (!part) return null;
        if (/^\s+$/.test(part)) return part;
        const wi = Math.min(counter.value++, MAX_WORD_INDEX);
        return (
          <span key={`${wi}-${i}`} className="tx-word" style={{ "--wi": wi } as CSSProperties}>
            {part}
          </span>
        );
      });
  }
  if (Array.isArray(node)) {
    return node.map((child, i) => {
      const result = splitToWords(child, counter);
      return isValidElement(result) && result.key == null ? cloneElement(result, { key: `n-${i}` }) : result;
    });
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    if (node.props.children === undefined) return node;
    return cloneElement(node as ReactElement<{ children?: ReactNode }>, { children: splitToWords(node.props.children, counter) });
  }
  return node;
}
