import { LoaderCircle } from "lucide-react";

export function DialogLoader({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="absolute inset-0 z-10 grid place-items-center rounded-3xl bg-card/85 backdrop-blur-sm"
    >
      <LoaderCircle className="h-8 w-8 animate-spin text-terracotta" />
    </div>
  );
}
