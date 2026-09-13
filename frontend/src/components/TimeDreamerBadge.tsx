import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function TimeDreamerBadge({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <TooltipProvider>
      <Tooltip
        open={open}
        onOpenChange={setOpen}
      >
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setOpen((current) => !current);
            }}
            className={cn(
              "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
              className,
            )}
          >
            <Badge className="border-amber-700/20 bg-amber-200/80 text-amber-950 hover:bg-amber-200 dark:border-amber-300/20 dark:bg-amber-300/25 dark:text-amber-100">
              Time Dreamer
            </Badge>
          </button>
        </TooltipTrigger>

        <TooltipContent className="max-w-56 text-center">
          Always expecting the task to take less time than it actually does. 😅
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
