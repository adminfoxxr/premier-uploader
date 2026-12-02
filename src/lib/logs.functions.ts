import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Changelog, ErrorLog } from "./types";

// Public: list changelogs (read-only timeline).
export const listChangelogs = createServerFn({ method: "GET" }).handler(
  async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Cloud env not configured");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client
      .from("changelogs")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Changelog[];
  },
);

// Admin: list error logs.
export const listErrorLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("error_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []) as ErrorLog[];
  });

// Public: insert an error log (from the error boundary).
export const logError = createServerFn({ method: "POST" })
  .validator((data) =>
    z
      .object({
        message: z.string().max(2000).optional(),
        stack: z.string().max(8000).optional(),
        route: z.string().max(500).optional(),
        severity: z.string().max(50).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return { ok: false };
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await client.from("error_logs").insert({
      message: data.message ?? "",
      stack: data.stack ?? null,
      route: data.route ?? null,
      severity: data.severity ?? "error",
    });
    return { ok: true };
  });
