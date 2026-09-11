import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createTemporaryId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `temporary-${crypto.randomUUID()}`;
  }

  return `temporary-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
