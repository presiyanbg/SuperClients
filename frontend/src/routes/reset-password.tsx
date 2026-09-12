import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate({ from: "/reset-password" });
  const { email = "", token = "" } = Route.useSearch() as {
    email?: string;
    token?: string;
  };
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <form
        className="w-full max-w-md rounded-3xl bg-card p-6 craft-shadow"
        onSubmit={async (event) => {
          event.preventDefault();
          setSubmitting(true);
          try {
            await api.post("/v1/reset-password", {
              email,
              token,
              password,
              password_confirmation: confirmation,
            });
            toast.success("Password updated. You can sign in now.");
            navigate({ to: "/auth" });
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Unable to reset password.",
            );
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <h1 className="font-display text-2xl font-bold">Set a new password</h1>

        <p className="mt-2 text-sm text-muted-foreground">{email}</p>

        <Input
          className="mt-5"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="New password"
          aria-label="New password"
          required
        />

        <Input
          className="mt-3"
          type="password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          placeholder="Confirm new password"
          aria-label="Confirm new password"
          required
        />

        <Button
          className="mt-5 w-full"
          type="submit"
          disabled={submitting || !token || !email}
        >
          Update password
        </Button>
      </form>
    </main>
  );
}
