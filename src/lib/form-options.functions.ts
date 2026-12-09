import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  formOptionsSchema,
  type FormOptions,
  type FormOptionsWithUsage,
} from "./form-options.server";

async function serviceClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

// Public: the shared Services and Tags lists for the job form.
export const getFormOptions = createServerFn({ method: "GET" }).handler(
  async (): Promise<FormOptionsWithUsage> => {
    const { readFormOptions } = await import("./form-options.server");
    return readFormOptions(await serviceClient());
  },
);

// Any signed-in technician can edit the shared lists.
export const updateFormOptions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => formOptionsSchema.parse(data))
  .handler(async ({ data }): Promise<FormOptions> => {
    const { saveFormOptions } = await import("./form-options.server");
    return saveFormOptions(await serviceClient(), data);
  });
