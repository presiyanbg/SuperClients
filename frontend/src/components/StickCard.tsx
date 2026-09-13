import { cn } from "@/lib/utils";
import { type Client } from "@/data/clients";
import { paintForIndex } from "@/data/themes";
import { useClients } from "@/context/clients-context";
import { useTheme } from "@/context/theme-context";
import { GooglyEyes } from "./GooglyEyes";
import { StatusPill } from "./StatusPill";
import { TimeDreamerBadge } from "./TimeDreamerBadge";

const spots = [
  { top: "44%", left: "18%", size: 26, rotate: -12 },
  { top: "56%", left: "52%", size: 20, rotate: 20 },
  { top: "70%", left: "24%", size: 24, rotate: 6 },
  { top: "82%", left: "50%", size: 16, rotate: -8 },
];

export function StickCard({
  client,
  onSelect,
}: {
  client: Client;
  onSelect: (client: Client) => void;
}) {
  const { paintIndex } = useClients();
  const { theme } = useTheme();
  const paint = paintForIndex(paintIndex(client.id), theme);

  return (
    <div
      className={cn(
        "group client-stick-jiggle relative flex h-[22rem] w-full max-w-[11rem] flex-col items-center overflow-hidden",
        "rounded-t-[2rem] rounded-b-[5.5rem] px-4 pt-6 pb-8 text-center",
        "craft-shadow transition-all duration-300 ease-out",
        "hover:-translate-y-2 hover:craft-shadow-lift focus-visible:-translate-y-2",
      )}
      style={paint}
    >
      <button
        type="button"
        onClick={() => onSelect(client)}
        aria-label={`Open details for ${client.name}`}
        className="absolute inset-0 rounded-t-[2rem] rounded-b-[5.5rem] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
      />

      {client.spotted &&
        spots.map((s, i) => (
          <span
            key={i}
            aria-hidden
            className="pointer-events-none absolute z-10 rounded-[45%] bg-foreground/75"
            style={{
              top: s.top,
              left: s.left,
              width: s.size,
              height: s.size * 0.85,
              transform: `rotate(${s.rotate}deg)`,
            }}
          />
        ))}

      <GooglyEyes className="relative z-10" />

      <h3 className="relative z-10 mt-4 font-display text-base leading-tight font-bold tracking-wide">
        {client.name}
      </h3>

      {client.timeDreamer && (
        <TimeDreamerBadge className="relative z-20 mt-1" />
      )}

      <p className="relative z-10 mt-1 text-[11px] font-medium opacity-75">
        {client.company}
      </p>

      <div className="relative z-10 mt-3">
        <StatusPill
          status={client.status}
          className="bg-card/80"
        />
      </div>

      <span
        aria-hidden
        className="relative z-10 mt-auto grid h-8 w-8 place-items-center rounded-full bg-card/85 craft-shadow transition-transform duration-300 group-hover:scale-110"
      >
        <span className="grid grid-cols-2 gap-[3px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-1 w-1 rounded-full bg-foreground/60"
            />
          ))}
        </span>
      </span>
    </div>
  );
}
