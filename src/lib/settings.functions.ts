import { createServerFn } from "@tanstack/react-start";
import type { AppSettings } from "./types";

// Public: read app settings (upload_target, media links, etc.).
export const getSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Cloud env not configured");
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.from("app_settings").select("*");
  if (error) throw new Error(error.message);
  const map: AppSettings = {};
  for (const row of data ?? []) map[row.key] = row.value;
  return map;
});
