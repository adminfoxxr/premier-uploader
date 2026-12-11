import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, KeyRound, UserPlus, RefreshCw, Copy, Mail } from "lucide-react";
import {
  adminListUsers,
  adminListInvitations,
  adminCreateInvitation,
  adminRevokeInvitation,
  adminResendInvitation,
  adminSendPasswordReset,
  adminRemoveUser,
} from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { fmtDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AdminCard,
  AdminSection,
  ConfirmButton,
  EmptyState,
  QueryError,
  TableSkeleton,
} from "@/components/admin-ui";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
  head: () => ({
    meta: [{ title: pageTitle("Users") }],
  }),
});

const errMsg = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

function AdminUsers() {
  const { adminPasscode } = useAuth();
  const qc = useQueryClient();
  const listUsersFn = useServerFn(adminListUsers);
  const listInvFn = useServerFn(adminListInvitations);
  const createInvFn = useServerFn(adminCreateInvitation);
  const revokeFn = useServerFn(adminRevokeInvitation);
  const resendFn = useServerFn(adminResendInvitation);
  const resetFn = useServerFn(adminSendPasswordReset);
  const removeFn = useServerFn(adminRemoveUser);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const usersQ = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => listUsersFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });
  const invQ = useQuery({
    queryKey: ["admin-invitations"],
    queryFn: () => listInvFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const users = usersQ.data ?? [];
  const pending = (invQ.data ?? []).filter((i) => i.status === "pending");

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    try {
      await createInvFn({ data: { passcode: adminPasscode!, email: inviteEmail.trim() } });
      toast.success(`Invite sent to ${inviteEmail.trim()}.`);
      setInviteEmail("");
      qc.invalidateQueries({ queryKey: ["admin-invitations"] });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(errMsg(err, "Couldn't send the invite."));
    } finally {
      setInviting(false);
    }
  };

  const revoke = async (id: string) => {
    try {
      await revokeFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Invite revoked.");
      await qc.invalidateQueries({ queryKey: ["admin-invitations"] });
    } catch (err) {
      toast.error(errMsg(err, "Couldn't revoke the invite."));
    }
  };

  const resend = async (id: string) => {
    setBusyId(id);
    try {
      await resendFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Invite resent.");
      qc.invalidateQueries({ queryKey: ["admin-invitations"] });
    } catch (err) {
      toast.error(errMsg(err, "Couldn't resend the invite."));
    } finally {
      setBusyId(null);
    }
  };

  const reset = async (id: string, email: string) => {
    setBusyId(id);
    try {
      await resetFn({ data: { passcode: adminPasscode!, email } });
      toast.success(`Password reset email sent to ${email}.`);
    } catch (err) {
      toast.error(errMsg(err, "Couldn't send the reset email."));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (userId: string) => {
    try {
      await removeFn({ data: { passcode: adminPasscode!, userId } });
      toast.success("User removed.");
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(errMsg(err, "Couldn't remove the user."));
    }
  };

  const copyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/accept-invite?token=${encodeURIComponent(token)}`,
      );
      toast.success("Invite link copied.");
    } catch {
      toast.error("Couldn't copy — your browser blocked clipboard access.");
    }
  };

  return (
    <div className="space-y-10">
      <AdminSection
        title="Invite a technician"
        description="They'll get an email with a link to set their password."
      >
        <AdminCard className="p-4 sm:p-5">
          <form onSubmit={invite} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="invite-email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="invite-email"
                  type="email"
                  autoComplete="off"
                  placeholder="technician@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="h-10 rounded-xl pl-9"
                  required
                />
              </div>
            </div>
            <Button type="submit" className="h-10 rounded-xl" disabled={inviting || !inviteEmail}>
              <UserPlus className="mr-1 h-4 w-4" /> {inviting ? "Sending…" : "Send invite"}
            </Button>
          </form>
        </AdminCard>
      </AdminSection>

      <AdminSection
        title="Pending invitations"
        description={invQ.data ? `${pending.length} waiting to be accepted` : undefined}
      >
        {invQ.isError ? (
          <QueryError error={invQ.error} onRetry={() => invQ.refetch()} />
        ) : invQ.isLoading ? (
          <TableSkeleton rows={2} />
        ) : pending.length === 0 ? (
          <EmptyState>No pending invitations.</EmptyState>
        ) : (
          <AdminCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((inv) => {
                  const expired = new Date(inv.expires_at).getTime() < Date.now();
                  return (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.email}</TableCell>
                      <TableCell>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            expired
                              ? "bg-accent/25 text-accent-foreground"
                              : "bg-secondary/15 text-secondary-foreground"
                          }`}
                        >
                          {expired ? "Expired" : "Invite sent"}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {fmtDate(inv.expires_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => copyLink(inv.token)}>
                            <Copy className="mr-1 h-3.5 w-3.5" /> Copy link
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === inv.id}
                            onClick={() => resend(inv.id)}
                          >
                            <RefreshCw
                              className={`mr-1 h-3.5 w-3.5 ${busyId === inv.id ? "animate-spin" : ""}`}
                            />
                            Resend
                          </Button>
                          <ConfirmButton
                            variant="ghost"
                            size="sm"
                            className="text-red-700 hover:bg-destructive/10 hover:text-red-800"
                            title="Revoke this invite?"
                            description={`The invite link sent to ${inv.email} will stop working.`}
                            confirmLabel="Revoke"
                            onConfirm={() => revoke(inv.id)}
                          >
                            <Trash2 className="mr-1 h-3.5 w-3.5" /> Revoke
                          </ConfirmButton>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </AdminCard>
        )}
      </AdminSection>

      <AdminSection
        title="Users"
        description={
          usersQ.data ? `${users.length} account${users.length === 1 ? "" : "s"}` : undefined
        }
      >
        {usersQ.isError ? (
          <QueryError error={usersQ.error} onRetry={() => usersQ.refetch()} />
        ) : usersQ.isLoading ? (
          <TableSkeleton />
        ) : users.length === 0 ? (
          <EmptyState>No users yet. Invite a technician above.</EmptyState>
        ) : (
          <AdminCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.email}</TableCell>
                    <TableCell>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize text-foreground">
                        {u.role}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {u.created_at ? fmtDate(u.created_at) : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyId === u.id}
                          onClick={() => reset(u.id, u.email)}
                        >
                          <KeyRound className="mr-1 h-3.5 w-3.5" /> Reset password
                        </Button>
                        <ConfirmButton
                          variant="ghost"
                          size="sm"
                          className="text-red-700 hover:bg-destructive/10 hover:text-red-800"
                          title="Remove this user?"
                          description={`${u.email} will lose access immediately. This can't be undone.`}
                          confirmLabel="Remove"
                          onConfirm={() => remove(u.id)}
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                        </ConfirmButton>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AdminCard>
        )}
      </AdminSection>
    </div>
  );
}
