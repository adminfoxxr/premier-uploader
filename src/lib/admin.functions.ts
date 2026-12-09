import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ADMIN_EMAIL } from "./app-config";
import { verifyPasscode } from "./admin-auth.server";
import { appOrigin } from "./app-origin.server";
import { listJobsPublic, getJobPublic, normalizeJobInput, type JobInput } from "./jobs.server";
import type { Job, Feedback, Invitation, Changelog, ErrorLog } from "./types";
import { formOptionsSchema, saveFormOptions, type FormOptions } from "./form-options.server";

// All admin functions are gated by the super-admin passcode (ADMIN_PASSCODE)
// and use the service-role client to bypass RLS. They are NOT behind
// requireSupabaseAuth — the passcode IS the auth.

function checkPasscode(passcode: string): void {
  const expected = process.env["ADMIN_PASSCODE"];
  if (!expected) throw new Error("Admin passcode is not configured.");
  if (!verifyPasscode(passcode, expected)) throw new Error("Invalid passcode.");
}

async function adminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const passcodeSchema = z.object({ passcode: z.string().min(1) });

// ---- Jobs (full CRUD over all users' jobs) ----

export const adminListJobs = createServerFn({ method: "POST" })
  .validator((data) =>
    z
      .object({
        passcode: z.string(),
        search: z.string().optional(),
        sortKey: z.enum(["created", "date", "name"]).optional(),
        sortDir: z.enum(["asc", "desc"]).optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(100).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { items, total } = await listJobsPublic(client, {
      search: data.search,
      tag: undefined,
      sortKey: data.sortKey ?? "created",
      sortDir: data.sortDir ?? "desc",
      page: data.page ?? 1,
      pageSize: data.pageSize ?? 20,
    });
    const { attachCreatorEmails } = await import("./creators.server");
    return { items: await attachCreatorEmails(client, items as Job[]), total };
  });

export const adminGetJob = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const job = await getJobPublic(client, data.id);
    return job as Job | null;
  });

const jobInputSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(5000).optional().nullable(),
  city: z.string().max(255).optional().nullable(),
  project_date: z.string().optional().nullable(),
  testimonial: z.string().max(2000).optional().nullable(),
  service: z.string().max(255).optional().nullable(),
  tags: z.array(z.string().max(60)).max(30).optional(),
  media: z
    .array(
      z.object({
        url: z.string(),
        name: z.string(),
        type: z.string(),
        fileId: z.string().optional(),
        cloudPath: z.string().optional(),
        folderId: z.string().optional(),
      }),
    )
    .optional(),
});

export const adminCreateJob = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), job: jobInputSchema }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const row = normalizeJobInput(data.job as JobInput);
    const { data: inserted, error } = await client
      .from("jobs")
      .insert(row as any)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return inserted as Job;
  });

export const adminUpdateJob = createServerFn({ method: "POST" })
  .validator((data) =>
    z.object({ passcode: z.string(), id: z.string(), patch: jobInputSchema.partial() }).parse(data),
  )
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const patch = normalizeJobInput(data.patch as JobInput);
    const { data: updated, error } = await client
      .from("jobs")
      .update(patch as any)
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return updated as Job;
  });

export const adminDeleteJob = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { error } = await client.from("jobs").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Feedback ----

export const adminListFeedback = createServerFn({ method: "POST" })
  .validator((data) => passcodeSchema.parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { data: rows, error } = await client
      .from("feedback")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []) as Feedback[];
  });

export const adminDeleteFeedback = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { error } = await client.from("feedback").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Invitations ----

export const adminListInvitations = createServerFn({ method: "POST" })
  .validator((data) => passcodeSchema.parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { data: rows, error } = await client
      .from("invitations")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []) as Invitation[];
  });

export const adminCreateInvitation = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), email: z.string().email() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const token = randomToken();
    const { data: inserted, error } = await client
      .from("invitations")
      .insert({
        email: data.email,
        token,
        status: "pending",
        invited_by: null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    // Send the real invite email via Cloud Auth Admin API.
    const redirect = `${appOrigin()}/accept-invite?token=${token}`;
    const { error: inviteErr } = await client.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: redirect,
    });
    if (inviteErr) throw new Error(inviteErr.message);
    return inserted as Invitation;
  });

export const adminRevokeInvitation = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { error } = await client
      .from("invitations")
      .update({ status: "revoked" })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminResendInvitation = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const token = randomToken();
    const { data: updated, error } = await client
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
    const redirect = `${appOrigin()}/accept-invite?token=${token}`;
    const { error: inviteErr } = await client.auth.admin.inviteUserByEmail(
      (updated as Invitation).email,
      { redirectTo: redirect },
    );
    if (inviteErr) throw new Error(inviteErr.message);
    return updated as Invitation;
  });

export const adminSendPasswordReset = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), email: z.string().email() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { error } = await client.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${appOrigin()}/set-password`,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Users ----

export const adminListUsers = createServerFn({ method: "POST" })
  .validator((data) => passcodeSchema.parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { data: users, error } = await client.auth.admin.listUsers();
    if (error) throw new Error(error.message);
    const { data: roles } = await client.from("user_roles").select("user_id, role");
    const roleMap = new Map<string, string>();
    for (const r of roles ?? []) roleMap.set(r.user_id, r.role);
    return (users.users ?? []).map((u) => ({
      id: u.id,
      email: u.email ?? "",
      created_at: u.created_at ?? "",
      role: roleMap.get(u.id) ?? "user",
    }));
  });

export const adminRemoveUser = createServerFn({ method: "POST" })
  .validator((data) => z.object({ passcode: z.string(), userId: z.string() }).parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { error } = await client.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Changelogs / Error logs (read-only) ----

export const adminListChangelogs = createServerFn({ method: "POST" })
  .validator((data) => passcodeSchema.parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { data: rows, error } = await client
      .from("changelogs")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []) as Changelog[];
  });

export const adminListErrorLogs = createServerFn({ method: "POST" })
  .validator((data) => passcodeSchema.parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { data: rows, error } = await client
      .from("error_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (rows ?? []) as ErrorLog[];
  });

// ---- Settings ----

export const adminGetSettings = createServerFn({ method: "POST" })
  .validator((data) => passcodeSchema.parse(data))
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { data: rows, error } = await client.from("app_settings").select("*");
    if (error) throw new Error(error.message);
    const map: Record<string, string> = {};
    for (const row of rows ?? []) map[row.key] = row.value;
    return map;
  });

export const adminUpdateSetting = createServerFn({ method: "POST" })
  .validator((data) =>
    z
      .object({ passcode: z.string(), key: z.string().min(1).max(100), value: z.string() })
      .parse(data),
  )
  .handler(async ({ data }) => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    const { error } = await client
      .from("app_settings")
      .upsert({ key: data.key, value: data.value });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- helpers (module-scope, browser-safe: pure + no env reads) ----

function randomToken(): string {
  // crypto.randomUUID is available in the Edge runtime.
  return (
    (
      (crypto as any).randomUUID?.() ??
      Math.random().toString(36).slice(2) + Date.now().toString(36)
    ).replace(/-/g, "") + Math.random().toString(36).slice(2)
  );
}

export { ADMIN_EMAIL };

// Super admin (passcode): edit the shared Services and Tags lists.
export const adminUpdateFormOptions = createServerFn({ method: "POST" })
  .validator((data) => formOptionsSchema.extend({ passcode: z.string() }).parse(data))
  .handler(async ({ data }): Promise<FormOptions> => {
    checkPasscode(data.passcode);
    const client = await adminClient();
    return saveFormOptions(client, { services: data.services, tags: data.tags });
  });
