import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { PageShell } from "@/components/layout";
import { useAuth } from "@/lib/auth-context";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
  ssr: false,
  head: () => ({
    meta: [{ title: pageTitle("Dashboard") }],
  }),
});

function DashboardLayout() {
  const { user, loading } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (loading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-4xl px-4 py-12">
          <div className="h-40 animate-pulse rounded-lg bg-muted" />
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <h1 className="font-heading text-2xl font-bold text-foreground">Sign in required</h1>
          <p className="mt-2 text-muted-foreground">
            You need a technician account to view your dashboard.
          </p>
          <Link
            to="/login"
            search={{ redirect: pathname }}
            className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
          >
            Go to sign in
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <nav className="mb-6 flex gap-2 text-sm">
          <Link
            to="/dashboard"
            activeProps={{ className: "font-semibold text-primary" }}
            className="text-muted-foreground hover:text-foreground"
          >
            Projects
          </Link>
          <span className="text-muted-foreground">/</span>
          <Link
            to="/dashboard/settings"
            activeProps={{ className: "font-semibold text-primary" }}
            className="text-muted-foreground hover:text-foreground"
          >
            Settings
          </Link>
        </nav>
        <Outlet />
      </div>
    </PageShell>
  );
}
