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
            className="global-loader fixed inset-0 z-100 grid place-items-center"
            role="status"
            aria-live="polite"
            aria-label="Loading"
        >
            <div className="global-loader-content">
                <div className="global-loader-face" aria-hidden="true">
                    <span className="global-loader-ray global-loader-ray-left-top" />
                    <span className="global-loader-ray global-loader-ray-left-middle" />
                    <span className="global-loader-ray global-loader-ray-left-bottom" />
                    <span className="global-loader-ray global-loader-ray-right-top" />
                    <span className="global-loader-ray global-loader-ray-right-middle" />
                    <span className="global-loader-ray global-loader-ray-right-bottom" />
                    <GooglyEyes size="md" />
                </div>
                <span className="global-loader-label">Loading</span>
                <span className="global-loader-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                </span>
            </div>
        </div>
    );
}
