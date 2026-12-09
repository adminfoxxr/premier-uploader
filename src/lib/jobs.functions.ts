import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  listJobsPublic,
  getJobPublic,
  listTagsPublic,
  normalizeJobInput,
  type JobInput,
} from "./jobs.server";
import type { Job } from "./types";

// ---- Public reads ----
// The archive is public: everyone sees every job. The jobs table only lets
// signed-in users read their own rows, so public reads go through the
// service-role client on the server (read-only, and never return creator emails).
async function readClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const listJobs = createServerFn({ method: "GET" })
  .validator((data) =>
    z
      .object({
        search: z.string().optional(),
        tag: z.string().optional(),
        sortKey: z.enum(["created", "date", "name"]).optional(),
        sortDir: z.enum(["asc", "desc"]).optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(100).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const client = await readClient();
    return listJobsPublic(client, {
      search: data.search,
      tag: data.tag,
      sortKey: data.sortKey ?? "created",
      sortDir: data.sortDir ?? "desc",
      page: data.page ?? 1,
      pageSize: data.pageSize ?? 20,
    } as any);
  });

export const getJob = createServerFn({ method: "GET" })
  .validator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const client = await readClient();
    const job = await getJobPublic(client, data.id);
    return job as Job | null;
  });

export const listAllTags = createServerFn({ method: "GET" }).handler(async () => {
  const client = await readClient();
  return listTagsPublic(client);
});

// ---- Protected writes (RLS-scoped to caller) ----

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

export const createJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => jobInputSchema.parse(data) as JobInput)
  .handler(async ({ data, context }) => {
    const row = { ...normalizeJobInput(data), created_by: context.userId };
    const { data: inserted, error } = await context.supabase
      .from("jobs")
      .insert(row as any)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return inserted as Job;
  });

export const updateJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ id: z.string(), patch: jobInputSchema.partial() }).parse(data))
  .handler(async ({ data, context }) => {
    const patch = normalizeJobInput(data.patch as JobInput);
    const { data: updated, error } = await context.supabase
      .from("jobs")
      .update(patch as any)
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return updated as Job;
  });

export const deleteJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("jobs").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Technician dashboard: every job, labelled with its creator's email.
export const listDashboardJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((data) =>
    z
      .object({
        sortKey: z.enum(["created", "date", "name"]).optional(),
        sortDir: z.enum(["asc", "desc"]).optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(100).optional(),
      })
      .optional()
      .parse(data),
  )
  .handler(async ({ data }) => {
    const client = await readClient();
    const { items, total } = await listJobsPublic(client, {
      search: undefined,
      tag: undefined,
      sortKey: data?.sortKey ?? "created",
      sortDir: data?.sortDir ?? "desc",
      page: data?.page ?? 1,
      pageSize: data?.pageSize ?? 100,
    });
    const { attachCreatorEmails } = await import("./creators.server");
    return { items: await attachCreatorEmails(client, items as Job[]), total };
  });
