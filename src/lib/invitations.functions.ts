import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { safeEqual } from "./admin-auth.server";
import { appOrigin } from "./app-origin.server";
import type { Invitation } from "./types";

function newToken() {
  return randomBytes(24).toString("hex");
}

// Admin: list invitations.
export const listInvitations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("invitations")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Invitation[];
  });

// Admin: create (send) an invitation.
export const createInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ email: z.string().email().max(255) }).parse(data))
  .handler(async ({ data, context }) => {
    const token = newToken();
    const { data: inserted, error } = await context.supabase
      .from("invitations")
      .insert({
        email: data.email,
        token,
        status: "pending",
        invited_by: context.userId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Send the invite email via Cloud Auth Admin API.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const redirect = `${appOrigin()}/accept-invite?token=${token}`;
    await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: redirect,
    });

    return inserted as Invitation;
  });

// Admin: resend an invitation (new token, reset status).
export const resendInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const token = newToken();
    const { data: updated, error } = await context.supabase
      .from("invitations")
      .update({
        token,
        status: "pending",
        expires_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      })
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const redirect = `${appOrigin()}/accept-invite?token=${token}`;
    await supabaseAdmin.auth.admin.inviteUserByEmail(updated.email, {
      redirectTo: redirect,
    });
    return updated as Invitation;
  });

// Admin: revoke a pending invitation.
export const revokeInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("invitations")
      .update({ status: "revoked" })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Admin: send a password reset email.
export const sendPasswordReset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ email: z.string().email() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${appOrigin()}/set-password`,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// What the public /accept-invite page is allowed to see about an invitation.
export type InvitationLookup = Pick<Invitation, "email" | "status" | "expires_at">;

// Public (token-holder) access goes through the service-role client on the
// server only. The invitations table has no anon/authenticated SELECT policy,
// so the public key can't list rows (emails and tokens).
async function findInvitationByToken(token: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await supabaseAdmin
    .from("invitations")
    .select("id, email, status, expires_at")
    .eq("token", token)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return { supabaseAdmin, row };
}

// Public: look up an invitation by token (for /accept-invite).
export const getInvitationByToken = createServerFn({ method: "GET" })
  .validator((data) => z.object({ token: z.string().min(1).max(200) }).parse(data))
  .handler(async ({ data }): Promise<InvitationLookup | null> => {
    const { supabaseAdmin, row } = await findInvitationByToken(data.token);
    if (!row) return null;
    let status = row.status as Invitation["status"];
    // Expire if past expires_at.
    if (status === "pending" && new Date(row.expires_at).getTime() < Date.now()) {
      await supabaseAdmin.from("invitations").update({ status: "expired" }).eq("id", row.id);
      status = "expired";
    }
    return { email: row.email, status, expires_at: row.expires_at };
  });

// Public: accept an invitation — set password for the invited user.
export const acceptInvitation = createServerFn({ method: "POST" })
  .validator((data) =>
    z
      .object({
        token: z.string().min(1).max(200),
        email: z.string().email(),
        password: z.string().min(8).max(128),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { row } = await findInvitationByToken(data.token);
    if (!row) throw new Error("Invitation not found.");
    if (!safeEqual(row.email, data.email)) throw new Error("Email does not match this invitation.");
    if (row.status !== "pending") throw new Error(`Invitation is ${row.status}.`);
    if (new Date(row.expires_at).getTime() < Date.now()) throw new Error("Invitation has expired.");

    // Anon client for auth calls only (no table access).
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Cloud env not configured");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Sign in / set password. The user was created by the invite email; we
    // verify by signing in with the new password (Cloud requires the user
    // exist). If the user doesn't exist yet, sign up.
    const { data: signIn, error: signInErr } = await client.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (signInErr) {
      // Try to update password via admin if user exists, else sign up.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: userList } = await supabaseAdmin.auth.admin.listUsers();
      const existing = (userList.users ?? []).find(
        (u) => u.email?.toLowerCase() === data.email.toLowerCase(),
      );
      if (existing) {
        const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
          password: data.password,
        });
        if (updErr) throw new Error(updErr.message);
      } else {
        const { error: signUpErr } = await client.auth.signUp({
          email: data.email,
          password: data.password,
        });
        if (signUpErr) throw new Error(signUpErr.message);
      }
    }
    void signIn;

    // Mark invitation accepted.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: markErr } = await supabaseAdmin
      .from("invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "pending");
    if (markErr) throw new Error(markErr.message);

    return { ok: true };
  });
