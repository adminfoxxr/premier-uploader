import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Send, UserPlus, RefreshCw, Copy } from "lucide-react";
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
import { APP_NAME } from "@/lib/app-config";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
  head: () => ({
    meta: [{ title: "Users — H2O Detections' Project Archive" }],
  }),
});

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
  const invitations = invQ.data ?? [];

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createInvFn({ data: { passcode: adminPasscode!, email: inviteEmail } });
      toast.success("Invite sent.");
      setInviteEmail("");
      qc.invalidateQueries({ queryKey: ["admin-invitations"] });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const revoke = async (id: string) => {
    try {
      await revokeFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Invite revoked.");
      qc.invalidateQueries({ queryKey: ["admin-invitations"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const resend = async (id: string) => {
    try {
      await resendFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Invite resent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const reset = async (email: string) => {
    try {
      await resetFn({ data: { passcode: adminPasscode!, email } });
      toast.success("Password reset email sent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const remove = async (userId: string) => {
    if (!confirm("Remove this user?")) return;
    try {
      await removeFn({ data: { passcode: adminPasscode!, userId } });
      toast.success("User removed.");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const inviteLink = (token: string) =>
    `${typeof window !== "undefined" ? window.location.origin : ""}/accept-invite?token=${token}`;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-heading text-xl font-semibold text-foreground">Invite a user</h2>
        <form onSubmit={invite} className="mt-3 flex items-end gap-3">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              type="email"
              placeholder="technician@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit">
            <UserPlus className="mr-1 h-4 w-4" /> Send invite
          </Button>
        </form>
      </div>

      <div>
        <h2 className="font-heading text-xl font-semibold text-foreground">Pending invitations</h2>
        {invitations.filter((i) => i.status === "pending").length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No pending invitations.</p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Invite link</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations
                  .filter((i) => i.status === "pending")
                  .map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.email}</TableCell>
                      <TableCell>
                        <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs">
                          Invite sent
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard?.writeText(inviteLink(inv.token));
                            toast.success("Link copied.");
                          }}
                        >
                          <Copy className="mr-1 h-3 w-3" /> Copy
                        </Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => resend(inv.id)}>
                          <RefreshCw className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => revoke(inv.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div>
        <h2 className="font-heading text-xl font-semibold text-foreground">Users</h2>
        {users.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No users yet.</p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-lg border border-border">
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
                    <TableCell className="capitalize">{u.role}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(u.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => reset(u.email)}>
                        <Send className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(u.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
