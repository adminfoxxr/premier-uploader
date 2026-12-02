import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { verifyAdminPasscode } from "@/lib/admin-auth.functions";
import { useAuth } from "@/lib/auth-context";
import { ADMIN_EMAIL } from "@/lib/app-config";
import { PageShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  ssr: false,
  head: () => ({
    meta: [{ title: "Admin — H2O Detections' Project Archive" }],
  }),
});

const NAV = [
  { to: "/admin", label: "Projects" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/feedback", label: "Feedback" },
  { to: "/admin/settings", label: "Settings" },
  { to: "/admin/changelogs", label: "Changelogs" },
  { to: "/admin/error-logs", label: "Error logs" },
] as const;

function AdminLayout() {
  const { isAdmin, loading, adminSignOut } = useAuth();

  if (loading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="h-40 animate-pulse rounded-lg bg-muted" />
        </div>
      </PageShell>
    );
  }

  if (!isAdmin) {
    return <AdminGate />;
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-heading text-2xl font-bold text-foreground">Admin</h1>
          <Button variant="outline" size="sm" onClick={adminSignOut}>
            <LogOut className="mr-1 h-4 w-4" /> Sign out
          </Button>
        </div>
        <nav className="mb-8 flex flex-wrap gap-2 border-b border-border pb-4">
          {NAV.map((n) => (
            <Button key={n.to} asChild variant="ghost" size="sm">
              <Link
                to={n.to}
                activeProps={{ className: "bg-primary text-primary-foreground" }}
                activeOptions={{ exact: true }}
              >
                {n.label}
              </Link>
            </Button>
          ))}
        </nav>
        <Outlet />
      </div>
    </PageShell>
  );
}

function AdminGate() {
  const navigate = useNavigate();
  const { adminSignIn } = useAuth();
  const verifyFn = useServerFn(verifyAdminPasscode);
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await verifyFn({ data: { passcode } });
      adminSignIn(res.email, passcode);
      toast.success("Signed in as admin.");
      navigate({ to: "/admin" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid passcode");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Super admin</CardTitle>
          <CardDescription>Enter the admin passcode to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="passcode">Passcode</Label>
              <Input
                id="passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Checking…" : "Sign in"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">{ADMIN_EMAIL}</p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
