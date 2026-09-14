import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getToken } from "@/lib/api";

let echo: Echo<"reverb"> | null = null;
let echoToken: string | null = null;

export function getEcho() {
  if (typeof window === "undefined") return null;

  const token = getToken();
  if (!token) return null;

  if (echo && echoToken === token) return echo;
  echo?.disconnect();

  const scheme =
    import.meta.env.VITE_REVERB_SCHEME ||
    window.location.protocol.replace(":", "");
  const host = import.meta.env.VITE_REVERB_HOST || window.location.hostname;
  const port = Number(
    import.meta.env.VITE_REVERB_PORT ||
      window.location.port ||
      (scheme === "https" ? 443 : 80),
  );

  window.Pusher = Pusher;
  echo = new Echo({
    broadcaster: "reverb",
    key: import.meta.env.VITE_REVERB_APP_KEY || "stickly-reverb-key",
    wsHost: host,
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === "https",
    enabledTransports: [scheme === "https" ? "wss" : "ws"],
    authEndpoint: "/api/broadcasting/auth",
    auth: { headers: { Authorization: `Bearer ${token}` } },
  });
  echoToken = token;

  return echo;
}
