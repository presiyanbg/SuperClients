import { useRef, type PointerEvent, type ReactNode } from "react";

const ACTIVATION_TARGET = [
  "button:not([disabled])",
  "a[href]",
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
  '[role="menuitem"]:not([aria-disabled="true"])',
  '[role="option"]:not([aria-disabled="true"])',
  '[role="switch"]:not([aria-disabled="true"])',
  '[role="checkbox"]:not([aria-disabled="true"])',
].join(",");

const CALENDAR_INTERACTION =
  "[data-calendar-column], [data-resize-handle], [data-calendar-interaction]";

const EDITABLE_TARGET = [
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([disabled]):not([readonly])',
  "textarea:not([disabled]):not([readonly])",
  "select:not([disabled])",
  '[contenteditable="true"]',
].join(",");

type PendingActivation = {
  target: HTMLElement;
  clientX: number;
  clientY: number;
  receivedClick: boolean;
};

function isTouchOrPen(event: PointerEvent<HTMLElement>) {
  return event.pointerType === "touch" || event.pointerType === "pen";
}

function activationTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const control = target.closest(ACTIVATION_TARGET);
  if (
    !(control instanceof HTMLElement) ||
    control.closest(CALENDAR_INTERACTION)
  ) {
    return null;
  }

  return control;
}

function editableTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const editable = target.closest(EDITABLE_TARGET);
  return editable instanceof HTMLElement ? editable : null;
}

/**
 * iPadOS normally turns touch and Pencil pointer events into clicks. When it
 * does not, activate the same semantic control after its pointer interaction.
 */
export function PointerActivationBridge({ children }: { children: ReactNode }) {
  const pendingActivation = useRef<PendingActivation | null>(null);

  return (
    <div
      onPointerDownCapture={(event) => {
        if (!isTouchOrPen(event) || event.button !== 0) return;
        editableTarget(event.target)?.focus({ preventScroll: true });
        const target = activationTarget(event.target);
        if (!target) return;

        pendingActivation.current = {
          target,
          clientX: event.clientX,
          clientY: event.clientY,
          receivedClick: false,
        };
      }}
      onPointerUpCapture={(event) => {
        const pending = pendingActivation.current;
        if (!pending || !isTouchOrPen(event)) return;
        if (
          pending.target !== activationTarget(event.target) ||
          Math.hypot(
            event.clientX - pending.clientX,
            event.clientY - pending.clientY,
          ) > 8
        ) {
          pendingActivation.current = null;
          return;
        }

        window.setTimeout(() => {
          if (
            !pending.receivedClick &&
            pending.target.isConnected &&
            !pending.target.matches(':disabled, [aria-disabled="true"]')
          ) {
            pending.target.click();
          }
          if (pendingActivation.current === pending) {
            pendingActivation.current = null;
          }
        }, 0);
      }}
      onPointerCancel={() => {
        pendingActivation.current = null;
      }}
      onClickCapture={(event) => {
        const pending = pendingActivation.current;
        if (pending && pending.target.contains(event.target as Node)) {
          pending.receivedClick = true;
        }
      }}
    >
      {children}
    </div>
  );
}
