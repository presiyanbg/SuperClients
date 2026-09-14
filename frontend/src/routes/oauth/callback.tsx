import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { setToken } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

export const Route = createFileRoute("/oauth/callback")({
  component: OauthCallbackPage,
});

function OauthCallbackPage() {
  const navigate = useNavigate({ from: "/oauth/callback" });
  const { refresh } = useAuth();
  const [message, setMessage] = useState("Completing sign-in…");

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const token = fragment.get("token");
    const error = fragment.get("error");
    const linked = fragment.get("linked");

    if (linked) {
      void navigate({ to: "/settings" });
      return;
    }

    if (!token) {
      setMessage(
        error ? "Sign-in could not be completed." : "Missing sign-in token.",
      );
      return;
    }

    setToken(token);
    void refresh().then(
      (user) => navigate({ to: user.isAdmin ? "/admin" : "/dashboard" }),
      () => setMessage("Sign-in could not be completed."),
    );
  }, [navigate, refresh]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <p className="rounded-3xl bg-card px-6 py-5 text-sm text-muted-foreground craft-shadow">
        {message}
      </p>
    </main>
  );
}
