import { Link, useRouter } from "@tanstack/react-router";
import {
  KeyRound,
  Plus,
  BookOpen,
  LogIn,
  LogOut,
  Droplets,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useAuth } from "@/lib/auth-context";
import { SHORT_NAME, ADMIN_EMAIL, FOOTER_COPYRIGHT, LOGO_URL } from "@/lib/app-config";
import { Button } from "@/components/ui/button";

const navBtn =
  "relative text-primary-foreground/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:bg-white/10";

export function TopBar() {
  const { user, admin, isAdmin, signOut, adminSignOut } = useAuth();
  const router = useRouter();
  const { scrollY } = useScroll();
  // Header tightens and gains a shadow once the page scrolls
  const height = useTransform(scrollY, [0, 80], [72, 60]);
  const shadow = useTransform(
    scrollY,
    [0, 80],
    ["0 0 0 rgba(0,0,0,0)", "0 8px 30px -12px rgba(11,31,63,0.55)"],
  );

  const handleSignOut = async () => {
    if (isAdmin) adminSignOut();
    if (user) await signOut();
    router.invalidate();
  };

  return (
    <motion.header
      style={{ boxShadow: shadow }}
      className="on-dark sticky top-0 z-40 w-full border-b border-white/10 bg-primary text-primary-foreground"
    >
      <motion.div
        style={{ height }}
        className="mx-auto flex max-w-7xl items-center justify-between px-4"
      >
        <Link to="/" aria-label={`${SHORT_NAME} home`} className="flex items-center">
          <img src={LOGO_URL} alt={SHORT_NAME} width={260} className="h-10 w-auto sm:h-12" />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm" className={navBtn}>
            <Link to="/how-to-use" aria-label="How to use">
              <BookOpen className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">How to use</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className={navBtn}>
            <Link to="/upload" aria-label="Upload job">
              <Plus className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Upload job</span>
            </Link>
          </Button>
          {user || isAdmin ? (
            <>
              <Link
                to={isAdmin ? "/admin" : "/dashboard"}
                aria-label={isAdmin ? "Admin" : "Dashboard"}
                title={`Signed in as ${isAdmin ? ADMIN_EMAIL : (user?.email ?? "")}`}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-sm text-primary-foreground/85 transition-colors hover:bg-white/15 hover:text-white sm:px-3"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">{isAdmin ? "Admin" : "Dashboard"}</span>
              </Link>
              <Button asChild variant="ghost" size="sm" className={navBtn}>
                <Link
                  to={isAdmin ? "/admin/settings" : "/dashboard/settings"}
                  aria-label="Settings"
                >
                  <Settings className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Settings</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                aria-label="Sign out"
                title={`Sign out (${isAdmin ? ADMIN_EMAIL : (user?.email ?? "")})`}
                className={navBtn}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.95 }}>
              <Button
                asChild
                size="sm"
                className="bg-accent text-accent-foreground shadow-md shadow-accent/25 hover:bg-accent/90"
              >
                <Link to="/login">
                  <LogIn className="mr-1 h-4 w-4" />
                  Sign in
                </Link>
              </Button>
            </motion.div>
          )}
        </nav>
      </motion.div>
    </motion.header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-gradient-to-b from-background to-muted/60 py-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-secondary-strong" />
          {FOOTER_COPYRIGHT}
        </span>
        <motion.span whileHover={{ rotate: 20, scale: 1.15 }}>
          <Link
            to="/admin"
            className="block text-muted-foreground transition-colors hover:text-primary"
            aria-label="Admin"
          >
            <KeyRound className="h-4 w-4" />
          </Link>
        </motion.span>
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar />
      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex-1"
      >
        {children}
      </motion.main>
      <Footer />
    </div>
  );
}
