import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_EMAIL } from "./app-config";

// Admin session is kept in localStorage (per spec). Cloud auth sessions are
// managed by the supabase client itself. The passcode is retained so admin
// server functions (which re-verify it) can be called from the client.
type AdminSession = { email: string; passcode: string } | null;

type AuthState = {
  // Cloud technician session
  user: User | null;
  session: Session | null;
  loading: boolean;
  // Super admin (passcode) session
  admin: AdminSession;
  isAdmin: boolean;
  adminPasscode: string | null;
  signOut: () => Promise<void>;
  adminSignIn: (email: string, passcode: string) => void;
  adminSignOut: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

const ADMIN_KEY = "pa_admin_session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState<AdminSession>(null);

  useEffect(() => {
    const restoreAdmin = () => {
      try {
        const raw = localStorage.getItem(ADMIN_KEY);
        setAdmin(raw ? (JSON.parse(raw) as AdminSession) : null);
      } catch {
        // ignore
      }
    };

    // Restore admin session from localStorage
    restoreAdmin();

    // Pick up admin-session changes made via setAdminSession (same-tab).
    const onStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_KEY || e.key === null) restoreAdmin();
    };
    window.addEventListener("storage", onStorage);

    // Cloud session
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      setLoading(false);
    });

    return () => {
      window.removeEventListener("storage", onStorage);
      sub.subscription.unsubscribe();
    };
  }, []);

  const refresh = async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    setUser(data.session?.user ?? null);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  const adminSignIn = (email: string, passcode: string) => {
    const sess = { email, passcode };
    localStorage.setItem(ADMIN_KEY, JSON.stringify(sess));
    setAdmin(sess);
  };

  const adminSignOut = () => {
    localStorage.removeItem(ADMIN_KEY);
    setAdmin(null);
  };

  const value = useMemo<AuthState>(
    () => ({
      user,
      session,
      loading,
      admin,
      isAdmin: !!admin && admin.email === ADMIN_EMAIL,
      adminPasscode: admin?.passcode ?? null,
      signOut,
      adminSignIn,
      adminSignOut,
      refresh,
    }),
    [user, session, loading, admin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// Backwards-compat helper for any caller that still imports it. The
// preferred path is useAuth().adminSignIn, which also updates in-memory state.
export function setAdminSession(email: string, passcode: string) {
  const sess = { email, passcode };
  localStorage.setItem(ADMIN_KEY, JSON.stringify(sess));
  // Dispatch a storage event so a live AuthProvider picks up the change.
  try {
    window.dispatchEvent(new StorageEvent("storage", { key: ADMIN_KEY }));
  } catch {
    // ignore
  }
}
