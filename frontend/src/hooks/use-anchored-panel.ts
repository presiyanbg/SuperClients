import { useLayoutEffect, useRef, useState } from "react";

type PanelPosition = {
  left: number;
  top: number;
  maxHeight: number;
};

export function useAnchoredPanel(
  anchorId?: string,
  anchorVersion?: string,
) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<PanelPosition | null>(null);

  useLayoutEffect(() => {
    if (!anchorId) {
      setPosition(null);
      return;
    }

    let frame = 0;
    let observer: ResizeObserver | null = null;
    const update = () => {
      const escapedId = window.CSS?.escape
        ? window.CSS.escape(anchorId)
        : anchorId;
      const anchor = document.querySelector<HTMLElement>(
        `[data-calendar-item-id="${escapedId}"]`,
      );
      const panel = panelRef.current;
      if (!anchor || !panel) return;

      const anchorBox = anchor.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      const gap = 12;
      const padding = 16;
      const panelWidth = Math.min(
        panelBox.width,
        416,
        window.innerWidth - padding * 2,
      );
      const availableRight = window.innerWidth - anchorBox.right - gap;
      const availableLeft = anchorBox.left - gap;
      let left =
        availableRight >= panelWidth
          ? anchorBox.right + gap
          : anchorBox.left - panelWidth - gap;

      if (
        availableRight < panelWidth &&
        availableLeft < panelWidth
      ) {
        left = Math.max(
          padding,
          Math.min(
            window.innerWidth - panelWidth - padding,
            anchorBox.right + gap,
          ),
        );
      }

      const top = Math.max(
        padding,
        Math.min(
          window.innerHeight - panelBox.height - padding,
          anchorBox.top,
        ),
      );
      const maxHeight = Math.max(160, window.innerHeight - top - padding);
      setPosition({ left, top, maxHeight });
    };
    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };

    update();
    scheduleUpdate();
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("scroll", scheduleUpdate, true);
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(scheduleUpdate);
      if (panelRef.current) observer.observe(panelRef.current);
      const escapedId = window.CSS?.escape
        ? window.CSS.escape(anchorId)
        : anchorId;
      const anchor = document.querySelector<HTMLElement>(
        `[data-calendar-item-id="${escapedId}"]`,
      );
      if (anchor) observer.observe(anchor);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate, true);
      observer?.disconnect();
    };
  }, [anchorId, anchorVersion]);

  return {
    panelRef,
    panelStyle: anchorId
      ? {
          left: position?.left ?? 16,
          top: position?.top ?? 16,
          maxHeight: position?.maxHeight ?? "calc(100vh - 2rem)",
          transform: "none",
        }
      : undefined,
  };
}
