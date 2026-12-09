// Shared Services and Tags lists offered in the job form. Stored as JSON arrays
// in app_settings (service_options, tag_options); written with the
// service-role client, since app_settings is read-only for app users.
import { z } from "zod";
import { SERVICE_SUGGESTIONS } from "./app-config";

export type FormOptions = { services: string[]; tags: string[] };
/** The lists, plus values used on saved jobs that aren't in them yet. */
export type FormOptionsWithUsage = FormOptions & { unlisted: FormOptions };

const SERVICES_KEY = "service_options";
const TAGS_KEY = "tag_options";

export const formOptionsSchema = z.object({
  services: z.array(z.string().max(255)).max(200),
  tags: z.array(z.string().max(60)).max(200),
});

// Minimal Supabase client shape (query builders are untyped here, as in jobs.server.ts).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SettingsClient = { from: (table: string) => any };

// Trim, drop blanks and case-insensitive duplicates; keep the given order.
function clean(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const v = raw.trim().replace(/\s+/g, " ");
    const k = v.toLowerCase();
    if (!v || seen.has(k)) continue;
    seen.add(k);
    out.push(v);
  }
  return out;
}

function parseList(value: string | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  try {
    const v = JSON.parse(value);
    return Array.isArray(v) ? clean(v.filter((x): x is string => typeof x === "string")) : [];
  } catch {
    return [];
  }
}

// Distinct services and tags already used on saved jobs, most used first.
async function readUsedValues(client: SettingsClient): Promise<FormOptions> {
  const { data, error } = await client.from("jobs").select("service, tags");
  if (error) throw new Error(error.message);
  const services = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const row of (data ?? []) as { service: string | null; tags: string[] | null }[]) {
    if (row.service?.trim())
      services.set(row.service.trim(), (services.get(row.service.trim()) ?? 0) + 1);
    for (const t of row.tags ?? []) if (t.trim()) tags.set(t.trim(), (tags.get(t.trim()) ?? 0) + 1);
  }
  const byUse = (m: Map<string, number>) =>
    clean([...m.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([v]) => v));
  return { services: byUse(services), tags: byUse(tags) };
}

const notIn = (list: string[], values: string[]) => {
  const have = new Set(list.map((v) => v.toLowerCase()));
  return values.filter((v) => !have.has(v.toLowerCase()));
};

export async function readFormOptions(client: SettingsClient): Promise<FormOptionsWithUsage> {
  const [{ data, error }, used] = await Promise.all([
    client.from("app_settings").select("key, value").in("key", [SERVICES_KEY, TAGS_KEY]),
    readUsedValues(client),
  ]);
  if (error) throw new Error(error.message);
  const rows = new Map<string, string>(
    (data ?? []).map((r: { key: string; value: string }) => [r.key, r.value]),
  );
  // Until someone saves a list, start it from the values already used on jobs
  // (plus the built-in services).
  const services =
    parseList(rows.get(SERVICES_KEY)) ?? clean([...used.services, ...SERVICE_SUGGESTIONS]);
  const tags = parseList(rows.get(TAGS_KEY)) ?? used.tags;
  return {
    services,
    tags,
    unlisted: { services: notIn(services, used.services), tags: notIn(tags, used.tags) },
  };
}

export async function saveFormOptions(
  client: SettingsClient,
  options: FormOptions,
): Promise<FormOptions> {
  const cleaned = { services: clean(options.services), tags: clean(options.tags) };
  const { error } = await client.from("app_settings").upsert([
    { key: SERVICES_KEY, value: JSON.stringify(cleaned.services) },
    { key: TAGS_KEY, value: JSON.stringify(cleaned.tags) },
  ]);
  if (error) throw new Error(error.message);
  return cleaned;
}
