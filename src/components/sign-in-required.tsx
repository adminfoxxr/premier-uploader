import { Link, useRouterState } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { PageShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

/** Shown on technician-only pages when nobody is signed in. Returns here after sign-in. */
export function SignInRequired({ message }: { message: string }) {
  const href = useRouterState({ select: (s) => s.location.href });
  const { loading } = useAuth();
  // The saved session is still being restored: don't flash "sign in required".
  if (loading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="h-40 animate-pulse rounded-lg bg-muted" />
        </div>
      </PageShell>
    );
  }
  return (
    <PageShell>
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-heading text-2xl font-bold text-foreground">Sign in required</h1>
        <p className="mt-2 text-muted-foreground">{message}</p>
        <Button asChild className="mt-6">
          <Link to="/login" search={{ redirect: href }}>
            <LogIn className="mr-1 h-4 w-4" /> Sign in
          </Link>
        </Button>
      </div>
    </PageShell>
  );
}
