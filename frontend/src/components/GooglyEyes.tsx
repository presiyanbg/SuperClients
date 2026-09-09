import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function usePointer() {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return pos;
}

function Eye({
  eyeClass,
  pupilClass,
  travel,
  pointer,
}: {
  eyeClass: string;
  pupilClass: string;
  travel: number;
  pointer: { x: number; y: number } | null;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!pointer || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const dx = pointer.x - (r.left + r.width / 2);
    const dy = pointer.y - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, dist / 120);
    setOffset({
      x: (dx / dist) * travel * scale,
      y: (dy / dist) * travel * scale,
    });
  }, [pointer, travel]);

  return (
    <span
      ref={ref}
      className={cn(
        "grid place-items-center rounded-full bg-card ring-1 ring-border/60",
        eyeClass,
      )}
    >
      <span
        className={cn(
          "rounded-full bg-foreground transition-transform duration-100 ease-out",
          pupilClass,
        )}
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      />
    </span>
  );
}

export function GooglyEyes({
  className,
  size = "md",
}: {
  className?: string;
  size?: "xs" | "sm" | "md";
}) {
  const pointer = usePointer();
  const eye =
    size === "xs"
      ? "h-2.5 w-2.5"
      : size === "sm"
        ? "h-4 w-4 craft-shadow"
        : "h-7 w-7 craft-shadow";
  const pupil =
    size === "xs" ? "h-1 w-1" : size === "sm" ? "h-1.5 w-1.5" : "h-3 w-3";
  const travel = size === "xs" ? 0.7 : size === "sm" ? 1.2 : 2.2;

  return (
    <div
      className={cn(
        "flex items-center justify-center",
        size === "xs" ? "gap-1" : "gap-1.5",
        className,
      )}
    >
      {[0, 1].map((i) => (
        <Eye
          key={i}
          eyeClass={eye}
          pupilClass={pupil}
          travel={travel}
          pointer={pointer}
        />
      ))}
    </div>
  );
}
