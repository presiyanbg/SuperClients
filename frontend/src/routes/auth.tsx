import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GooglyEyes } from "@/components/GooglyEyes";
import { OauthButtons } from "@/components/OauthButtons";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: search.mode === "register" ? "register" : "login",
  }),
  head: () => ({
    meta: [
      { title: "Login — Stickly" },
      {
        name: "description",
        content:
          "Sign in or create a Stickly account to manage your clients on craft-stick cards.",
      },
      { property: "og:title", content: "Login — Stickly" },
      {
        property: "og:description",
        content: "Sign in or create a Stickly account.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate({ from: "/auth" });
  const { mode: initialMode } = Route.useSearch();
  const { login, register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  const [loading, setLoading] = useState(false);
  const [requestingReset, setRequestingReset] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "login") {
        const user = await login(email, password);
        navigate({ to: user.isAdmin ? "/admin" : "/dashboard" });
      } else {
        await register(name, email, password, passwordConfirmation);
        navigate({ to: "/dashboard" });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const requestPasswordReset = async () => {
    if (!email) {
      setError("Enter your email address first.");
      return;
    }

    setError(null);
    setRequestingReset(true);

    try {
      const response = await api.post<{ message: string }>(
        "/v1/forgot-password",
        {
          email,
        },
      );
      toast.success(response.message);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to request a reset link.",
      );
    } finally {
      setRequestingReset(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="h-3 w-full bg-gradient-to-r from-sage via-mustard to-rose"
      />

      <header className="px-5 py-4 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
        <div className="w-full max-w-sm rounded-[2rem] bg-card p-7 craft-shadow">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 inline-flex items-center justify-center rounded-t-xl rounded-b-2xl bg-terracotta px-4 pt-2.5 pb-4 craft-shadow">
              <GooglyEyes size="sm" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-wide text-foreground">
              Welcome to Stickly
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to see your craft table.
            </p>
          </div>

          <Tabs
            defaultValue="login"
            value={mode}
            onValueChange={(value) =>
              setMode(value === "register" ? "register" : "login")
            }
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 rounded-full bg-accent p-1">
              <TabsTrigger
                value="login"
                className="rounded-full text-sm font-semibold data-[state=active]:bg-card data-[state=active]:craft-shadow"
              >
                Login
              </TabsTrigger>
              <TabsTrigger
                value="register"
                className="rounded-full text-sm font-semibold data-[state=active]:bg-card data-[state=active]:craft-shadow"
              >
                Register
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form
                onSubmit={handleSubmit}
                className="mt-4 space-y-4"
              >
                {error && <div className="text-sm text-rose-500">{error}</div>}
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-muted-foreground hover:text-foreground"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {loading ? "Signing in…" : "Sign in"}
                </Button>

                <button
                  type="button"
                  disabled={requestingReset}
                  onClick={requestPasswordReset}
                  className="w-full text-sm font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {requestingReset
                    ? "Sending reset link…"
                    : "Forgot your password?"}
                </button>

                <OauthButtons />
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form
                onSubmit={handleSubmit}
                className="mt-4 space-y-4"
              >
                {error && <div className="text-sm text-rose-500">{error}</div>}
                <div className="space-y-1.5">
                  <Label htmlFor="register-name">Full name</Label>
                  <Input
                    id="register-name"
                    type="text"
                    placeholder="Jordan Doe"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="register-email">Email</Label>
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="register-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-muted-foreground hover:text-foreground"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="register-password-confirmation">
                    Confirm password
                  </Label>
                  <Input
                    id="register-password-confirmation"
                    type="password"
                    placeholder="••••••••"
                    required
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {loading ? "Creating…" : "Create account"}
                </Button>

                <OauthButtons />
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
