import { Button } from "@/components/ui/button";
import { Apple } from "lucide-react";

const providers = [
  {
    id: "google",
    label: "Google",
    className:
      "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  },
  {
    id: "apple",
    label: "Apple",
    className: "bg-black text-white hover:bg-black/85",
  },
  {
    id: "yahoo",
    label: "Yahoo",
    className: "bg-[#6001d2] text-white hover:bg-[#4d00aa]",
  },
] as const;

export function OauthButtons() {
  const beginOauth = (provider: (typeof providers)[number]["id"]) => {
    const apiBase = (import.meta.env.VITE_API_BASE as string) || "";
    window.location.assign(
      `${apiBase.replace(/\/$/, "")}/api/auth/${provider}/redirect`,
    );
  };

  return (
    <div className="mt-5 space-y-2">
      <div className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        Or continue with
      </div>

      {providers.map((provider) => (
        <Button
          key={provider.id}
          type="button"
          variant="outline"
          onClick={() => beginOauth(provider.id)}
          className={`w-full rounded-full font-semibold ${provider.className}`}
        >
          <span
            aria-hidden
            className="w-5 text-center text-base"
          >
            {provider.id === "apple" ? (
              <Apple className="h-4 w-4" />
            ) : provider.id === "google" ? (
              "G"
            ) : (
              "Y!"
            )}
          </span>
          Continue with {provider.label}
        </Button>
      ))}
    </div>
  );
}
