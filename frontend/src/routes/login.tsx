import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/auth-context";
import { OauthButtons } from "@/components/OauthButtons";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Login — Stickly" }] }),
  component: Login,
});

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate({ from: "/login" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const user = await login(email, password);
      navigate({ to: user.isAdmin ? "/admin" : "/dashboard" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold mb-4">Sign in</h1>
        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {error && <div className="text-sm text-rose-500">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-muted-foreground">
              Email
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              className="mt-1 block w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground">
              Password
            </label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
              className="mt-1 block w-full"
            />
          </div>
          <div className="flex items-center justify-between">
            <button
              disabled={loading}
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
            <Link
              to="/register"
              className="text-sm text-muted-foreground"
            >
              Create account
            </Link>
          </div>

          <OauthButtons />
        </form>
      </div>
    </div>
  );
}
