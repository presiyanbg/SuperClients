import { LoaderCircle } from "lucide-react";
import { GooglyEyes } from "@/components/GooglyEyes";

export function MainLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading application"
      className="fixed inset-0 z-50 grid place-items-center bg-background/85 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-card px-8 py-7 craft-shadow">
        <GooglyEyes size="md" />

        <LoaderCircle className="h-8 w-8 animate-spin text-terracotta" />

        <span className="font-display text-sm font-bold tracking-[0.08em]">
          Loading Stickly
        </span>
      </div>
    </div>
  );
}
