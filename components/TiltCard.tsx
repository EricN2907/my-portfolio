"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

export default function TiltCard({
  children,
  className = "",
  maxTilt = 8,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || frame.current) return;
    const { currentTarget: card, clientX, clientY } = event;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      if (matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
      const rect = card.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width - 0.5;
      const y = (clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${-y * maxTilt}deg) rotateY(${x * maxTilt}deg)`;
    });
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    event.currentTarget.style.removeProperty("transform");
  }

  return (
    <div className={`tilt-card-wrapper ${className}`} onPointerMove={move}
      onPointerLeave={reset} onPointerCancel={reset}>
      {children}
    </div>
  );
}
