import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Eye, EyeOff, HardHat, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageTitle } from "@/lib/app-config";

// Only allow same-site paths as a post-login destination (no "//evil.com").
function safeRedirect(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : undefined;
}

export const Route = createFileRoute("/login")({
  component: LoginPage,
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => ({
    meta: [{ title: pageTitle("Technician sign in") }],
  }),
});

type Mode = "signin" | "forgot" | "sent";

function LoginPage() {
  const { redirect } = Route.useSearch();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const destination = redirect ?? "/dashboard";

  // Already signed in (or just signed in): go to the destination.
  useEffect(() => {
    if (!loading && user) navigate({ to: destination, replace: true });
  }, [loading, user, destination, navigate]);

  const onSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (err) {
      setError(
        /invalid login credentials/i.test(err.message)
          ? "That email and password don't match. Try again, or reset your password."
          : /email not confirmed/i.test(err.message)
            ? "Your account isn't activated yet. Use the link in your invite email."
            : err.message,
      );
      return;
    }
    toast.success("Signed in.");
    // The auth listener updates `user`; the effect above navigates.
  };

  const onForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/set-password`,
    });
    setSubmitting(false);
    if (err) {
      setError(err.message);
      return;
    }
    setMode("sent");
  };

  return (
    <PageShell>
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="w-full max-w-sm"
        >
          <div className="rounded-2xl border border-border bg-card p-8 shadow-xl shadow-primary/5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              {mode === "sent" ? (
                <MailCheck className="h-6 w-6" />
              ) : (
                <HardHat className="h-6 w-6" />
              )}
            </div>

            {mode === "sent" ? (
              <>
                <h1 className="mt-5 text-center font-heading text-xl font-bold text-foreground">
                  Check your email
                </h1>
                <p className="mt-2 text-center text-sm text-muted-foreground">
                  If an account exists for <span className="font-medium">{email.trim()}</span>,
                  we've sent a link to set a new password.
                </p>
                <Button
                  variant="outline"
                  className="mt-6 h-10 w-full rounded-xl"
                  onClick={() => {
                    setMode("signin");
                    setPassword("");
                  }}
                >
                  Back to sign in
                </Button>
              </>
            ) : (
              <>
                <h1 className="mt-5 text-center font-heading text-xl font-bold text-foreground">
                  {mode === "forgot" ? "Reset your password" : "Technician sign in"}
                </h1>
                <p className="mt-1 text-center text-sm text-muted-foreground">
                  {mode === "forgot"
                    ? "Enter your email and we'll send you a reset link."
                    : "Sign in to upload jobs and manage your projects."}
                </p>
                <form
                  onSubmit={mode === "forgot" ? onForgot : onSignIn}
                  className="mt-6 space-y-4"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
                      className="h-10 rounded-xl"
                      autoFocus
                      required
                    />
                  </div>

                  {mode === "signin" && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password">Password</Label>
                        <button
                          type="button"
                          onClick={() => {
                            setMode("forgot");
                            setError("");
                          }}
                          className="rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Input
                          id="password"
                          type={show ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setError("");
                          }}
                          aria-invalid={!!error}
                          aria-describedby={error ? "login-error" : undefined}
                          className="h-10 rounded-xl pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShow((s) => !s)}
                          aria-label={show ? "Hide password" : "Show password"}
                          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <motion.p
                      id="login-error"
                      role="alert"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: [0, -4, 4, -2, 0] }}
                      className="text-sm text-red-700"
                    >
                      {error}
                    </motion.p>
                  )}

                  <Button
                    type="submit"
                    className="h-10 w-full rounded-xl"
                    disabled={submitting || !email.trim() || (mode === "signin" && !password)}
                  >
                    {mode === "forgot"
                      ? submitting
                        ? "Sending…"
                        : "Send reset link"
                      : submitting
                        ? "Signing in…"
                        : "Sign in"}
                  </Button>

                  {mode === "forgot" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin");
                        setError("");
                      }}
                      className="mx-auto block rounded text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Back to sign in
                    </button>
                  )}
                </form>
                {mode === "signin" && (
                  <p className="mt-6 text-center text-xs text-muted-foreground">
                    New technician? Ask your administrator for an invite.
                  </p>
                )}
              </>
            )}
          </div>
          <div className="mt-5 flex items-center justify-between text-sm">
            <Link
              to="/"
              className="flex items-center gap-1 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-4 w-4" /> Back to the archive
            </Link>
            <Link
              to="/admin"
              className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Super admin
            </Link>
          </div>
        </motion.div>
      </div>
    </PageShell>
  );
}
