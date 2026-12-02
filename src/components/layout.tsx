import { Link, useRouter } from "@tanstack/react-router";
import { KeyRound, Plus, BookOpen, LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { SHORT_NAME, ADMIN_EMAIL, FOOTER_COPYRIGHT } from "@/lib/app-config";
import { Button } from "@/components/ui/button";

export function TopBar() {
  const { user, admin, isAdmin, signOut, adminSignOut } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    if (isAdmin) adminSignOut();
    if (user) await signOut();
    router.invalidate();
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-primary text-primary-foreground shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="font-heading text-lg font-bold tracking-tight">
          {SHORT_NAME}
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <Link to="/how-to-use">
              <BookOpen className="mr-1 h-4 w-4" />
              <span className="hidden sm:inline">How to use</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <Link to="/upload">
              <Plus className="mr-1 h-4 w-4" />
              <span className="hidden sm:inline">Upload job</span>
            </Link>
          </Button>
          {user || isAdmin ? (
            <>
              <Link
                to={isAdmin ? "/admin" : "/dashboard/settings"}
                className="hidden text-sm text-primary-foreground/80 hover:text-primary-foreground sm:inline"
              >
                {isAdmin ? ADMIN_EMAIL : user?.email}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-primary-foreground hover:bg-primary-foreground/10"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button
              asChild
              variant="secondary"
              size="sm"
            >
              <Link to="/admin">
                <LogIn className="mr-1 h-4 w-4" />
                Sign in
              </Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-primary/5 py-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-sm text-muted-foreground">
        <span>{FOOTER_COPYRIGHT}</span>
        <Link
          to="/admin"
          className="text-muted-foreground transition-colors hover:text-primary"
          aria-label="Admin"
        >
          <KeyRound className="h-4 w-4" />
        </Link>
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
