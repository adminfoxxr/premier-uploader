import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  getInvitationByToken,
  acceptInvitation,
  type InvitationLookup,
} from "@/lib/invitations.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/accept-invite")({
  component: AcceptInvite,
  validateSearch: (search: Record<string, unknown>) => ({
    token: (search["token"] as string) ?? "",
  }),
  ssr: false,
  head: () => ({
    meta: [{ title: pageTitle("Accept invite") }],
  }),
});

function AcceptInvite() {
  const { token } = useSearch({ from: "/accept-invite" });
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [invite, setInvite] = useState<InvitationLookup | null>(null);
  const [checked, setChecked] = useState(false);
  const [lookupError, setLookupError] = useState(false);
  const getFn = useServerFn(getInvitationByToken);
  const acceptFn = useServerFn(acceptInvitation);

  useEffect(() => {
    if (!token) {
      setChecked(true);
      return;
    }
    getFn({ data: { token } })
      .then((r) => {
        setInvite(r);
        if (r) setEmail(r.email);
      })
      .catch(() => setLookupError(true))
      .finally(() => setChecked(true));
  }, [token]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await acceptFn({ data: { token, email, password } });
      // Sign straight in with the new password.
      const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
      if (signInErr) {
        toast.success("Account activated! Sign in with your new password.");
        navigate({ to: "/login" });
        return;
      }
      toast.success("Account activated. Welcome!");
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  if (!checked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Checking invitation…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Accept your invitation</CardTitle>
          <CardDescription>Set a password to activate your technician account.</CardDescription>
        </CardHeader>
        <CardContent>
          {lookupError ? (
            <p className="text-sm text-destructive">
              We couldn't check this invitation right now. Please try again in a moment.
            </p>
          ) : !invite ? (
            <p className="text-sm text-destructive">
              This invitation is invalid, expired, or has been revoked.
            </p>
          ) : invite.status !== "pending" ? (
            <p className="text-sm text-destructive">
              This invitation is {invite.status}. Contact your administrator.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">New password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Activating…" : "Activate account"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
