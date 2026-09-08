import { useEffect, useState } from "react";
import { GooglyEyes } from "@/components/GooglyEyes";
import { getActiveRequestCount } from "@/lib/api";

export function GlobalLoader() {
    const [activeRequests, setActiveRequests] = useState(getActiveRequestCount);

    useEffect(() => {
        const onRequestState = (event: Event) => {
            setActiveRequests((event as CustomEvent<number>).detail);
        };

        window.addEventListener("stickly:request-state", onRequestState);
        return () =>
            window.removeEventListener("stickly:request-state", onRequestState);
    }, []);

    if (activeRequests === 0) return null;

    return (
        <div
            className="fixed inset-0 z-100 grid place-items-center bg-background/70 backdrop-blur-[2px]"
            role="status"
            aria-live="polite"
            aria-label="Loading"
        >
            <div className="craft-shadow flex min-w-32 flex-col items-center gap-3 rounded-xl border-2 border-foreground/10 bg-card px-7 py-5">
                <GooglyEyes size="md" />
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Loading
                </span>
            </div>
        </div>
    );
}
