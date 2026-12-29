"use client";

import { useEffect, useRef } from "react";

export default function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const percent = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    let lastPercent = -1;
    function update() {
      frame = 0;
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const ratio = height > 0 ? Math.min(1, Math.max(0, y / height)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${ratio})`;
      button.current?.classList.toggle("visible", y > 350);
      const rounded = Math.round(ratio * 100);
      if (percent.current && rounded !== lastPercent) {
        percent.current.textContent = rounded + "%";
        lastPercent = rounded;
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div ref={bar} className="scroll-progress-bar" aria-hidden="true" />
      <button ref={button} className="back-to-top-btn" aria-label="Back to top"
        onClick={() => window.scrollTo({
          top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        })}>
        <i className="fa-solid fa-arrow-up" />
        <span ref={percent} className="scroll-indicator-text" />
      </button>
    </>
  );
}
