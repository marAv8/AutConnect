"use client";

import { useEffect, useRef, type ReactNode, type TouchEvent } from "react";

const excluded = "a, button, input, textarea, select, label, summary, [tabindex]:not([data-chapter-content]), [contenteditable], [role=button], [data-carousel]";

export default function ChapterCard({ children, ...props }: {
  children: ReactNode;
  className: string;
  "aria-labelledby": string;
}) {
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    function resetScroll() {
      const content = card.current?.querySelector<HTMLElement>("[data-chapter-content]");
      if (content) content.scrollTop = 0;
    }
    window.addEventListener("pageshow", resetScroll);
    return () => window.removeEventListener("pageshow", resetScroll);
  }, []);

  const start = useRef<{ x: number; y: number } | null>(null);

  function begin(event: TouchEvent<HTMLElement>) {
    start.current = null;
    const touch = event.touches[0];
    if (event.touches.length !== 1 || (event.target as Element).closest(excluded) ||
        touch.clientX < 24 || touch.clientX > window.innerWidth - 24) return;
    start.current = { x: touch.clientX, y: touch.clientY };
  }

  function move(event: TouchEvent<HTMLElement>) {
    if (!start.current) return;
    const touch = event.touches[0];
    if (event.touches.length !== 1 || (Math.abs(touch.clientY - start.current.y) > 12 &&
        Math.abs(touch.clientY - start.current.y) >= Math.abs(touch.clientX - start.current.x))) {
      start.current = null;
    }
  }

  function end(event: TouchEvent<HTMLElement>) {
    const origin = start.current;
    start.current = null;
    if (!origin || event.touches.length || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (Math.abs(dx) < 45 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    const direction = dx < 0 ? "next" : "prev";
    event.currentTarget.querySelector<HTMLAnchorElement>(`a[rel="${direction}"]`)?.click();
  }

  return (
    <article {...props} ref={card} onTouchStart={begin} onTouchMove={move} onTouchEnd={end}
      onTouchCancel={() => { start.current = null; }}>
      {children}
    </article>
  );
}
