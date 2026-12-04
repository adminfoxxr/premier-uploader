import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "motion/react";
import {
  Lock,
  LogOut,
  FolderKanban,
  Users,
  MessageSquare,
  Settings,
  History,
  Bug,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { verifyAdminPasscode } from "@/lib/admin-auth.functions";
import { useAuth } from "@/lib/auth-context";
import { ADMIN_EMAIL } from "@/lib/app-config";
import { PageShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  ssr: false,
  head: () => ({
    meta: [{ title: "Admin — H2O Detections' Project Archive" }],
  }),
});

const NAV = [
  { to: "/admin", label: "Projects", icon: FolderKanban },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/feedback", label: "Feedback", icon: MessageSquare },
  { to: "/admin/settings", label: "Settings", icon: Settings },
  { to: "/admin/changelogs", label: "Changelogs", icon: History },
  { to: "/admin/error-logs", label: "Error logs", icon: Bug },
] as const;

function AdminLayout() {
  const { isAdmin, loading, adminSignOut } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname.replace(/\/$/, "") });

  if (loading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="skeleton-shimmer h-64 rounded-2xl" />
        </div>
      </PageShell>
    );
  }

  if (!isAdmin) {
    return <AdminGate />;
  }

  return (
    <PageShell>
      <div className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">Admin</h1>
                <p className="text-sm text-muted-foreground">Signed in as {ADMIN_EMAIL}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={adminSignOut}>
              <LogOut className="mr-1 h-4 w-4" /> Sign out
            </Button>
          </div>
          <nav
            aria-label="Admin sections"
            className="-mx-4 mt-6 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none]"
          >
            {NAV.map((n) => {
              const active = pathname === n.to;
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex shrink-0 items-center gap-2 rounded-t-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <n.icon className={`h-4 w-4 ${active ? "text-secondary-strong" : ""}`} />
                  {n.label}
                  {active && (
                    <motion.span
                      layoutId="admin-tab"
                      className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-secondary-strong"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <Outlet />
      </div>
    </PageShell>
  );
}

function AdminGate() {
  const { adminSignIn } = useAuth();
  const verifyFn = useServerFn(verifyAdminPasscode);
  const [passcode, setPasscode] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await verifyFn({ data: { passcode } });
      // Signing in flips isAdmin, which swaps this gate for the admin layout in place
      adminSignIn(res.email, passcode);
      toast.success("Signed in as admin.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid passcode");
    } finally {
      setSubmitting(false);
    }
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
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-center font-heading text-xl font-bold text-foreground">
              Super admin
            </h1>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Enter the admin passcode to continue.
            </p>
            <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="passcode">Passcode</Label>
                <div className="relative">
                  <Input
                    id="passcode"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      setError("");
                    }}
                    aria-invalid={!!error}
                    aria-describedby={error ? "passcode-error" : undefined}
                    className="h-10 rounded-xl pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Hide passcode" : "Show passcode"}
                    className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {error && (
                  <motion.p
                    id="passcode-error"
                    role="alert"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: [0, -4, 4, -2, 0] }}
                    className="text-sm text-red-700"
                  >
                    {error}
                  </motion.p>
                )}
              </div>
              <Button
                type="submit"
                className="h-10 w-full rounded-xl"
                disabled={submitting || !passcode}
              >
                {submitting ? "Checking…" : "Sign in"}
              </Button>
            </form>
          </div>
          <Link
            to="/"
            className="mx-auto mt-5 flex w-fit items-center gap-1 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" /> Back to the archive
          </Link>
        </motion.div>
      </div>
    </PageShell>
  );
}
