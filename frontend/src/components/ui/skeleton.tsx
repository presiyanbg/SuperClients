import { cn } from "@/lib/utils";

function Skeleton({
  className,
  variant = "block",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "block" | "box" | "row" | "circle" | "line";
}) {
  return (
    <div
      className={cn(
        "animate-pulse bg-primary/10",
        {
          "rounded-md": variant === "block" || variant === "line",
          "rounded-3xl craft-shadow": variant === "box",
          "rounded-2xl": variant === "row",
          "rounded-full": variant === "circle",
        },
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
