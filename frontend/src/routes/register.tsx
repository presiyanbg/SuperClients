import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/auth-context";
import { OauthButtons } from "@/components/OauthButtons";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Register — Stickly" }] }),
  component: Register,
});

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate({ from: "/register" });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register(name, email, password, passwordConfirmation);
      navigate({ to: "/dashboard" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold mb-4">Create account</h1>
        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {error && <div className="text-sm text-rose-500">{error}</div>}
          <div>
            <label
              className="block text-sm font-medium text-muted-foreground"
              htmlFor="register-name"
            >
              Name
            </label>
            <input
              id="register-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
              required
              className="mt-1 block w-full"
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-muted-foreground"
              htmlFor="register-email"
            >
              Email
            </label>
            <input
              id="register-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              className="mt-1 block w-full"
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-muted-foreground"
              htmlFor="register-password"
            >
              Password
            </label>
            <input
              id="register-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
              className="mt-1 block w-full"
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-muted-foreground"
              htmlFor="register-password-confirmation"
            >
              Confirm password
            </label>
            <input
              id="register-password-confirmation"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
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
              {loading ? "Creating…" : "Create account"}
            </button>
            <Link
              to="/login"
              className="text-sm text-muted-foreground"
            >
              Sign in
            </Link>
          </div>

          <OauthButtons />
        </form>
      </div>
    </div>
  );
}
