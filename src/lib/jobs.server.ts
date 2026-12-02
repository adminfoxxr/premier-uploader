// Server-side helpers for jobs CRUD. Uses the publishable client for public
// hub reads (so the public can see all jobs) and the RLS-scoped context client
// for authenticated writes.

export type ListJobsOpts = {
  search: string | undefined;
  tag: string | undefined;
  sortKey: "created" | "date" | "name";
  sortDir: "asc" | "desc";
  page: number;
  pageSize: number;
};

type SupabaseLike = {
  from: (table: string) => any;
};

export async function listJobsPublic(
  client: SupabaseLike,
  opts: ListJobsOpts,
): Promise<{ items: any[]; total: number }> {
  let q = client.from("jobs").select("*", { count: "exact" });

  if (opts.search) {
    q = q.or(
      `title.ilike.%${opts.search}%,description.ilike.%${opts.search}%,city.ilike.%${opts.search}%,service.ilike.%${opts.search}%`,
    );
  }
  if (opts.tag) {
    q = q.contains("tags", [opts.tag]);
  }

  const sortCol =
    opts.sortKey === "created"
      ? "created_at"
      : opts.sortKey === "date"
        ? "project_date"
        : "title";
  q = q.order(sortCol, {
    ascending: opts.sortDir === "asc",
    nullsFirst: opts.sortKey === "date" ? false : undefined,
  });

  const from = (opts.page - 1) * opts.pageSize;
  q = q.range(from, from + opts.pageSize - 1);

  const { data, error, count } = await q;
  if (error) throw new Error(error.message);
  return { items: data ?? [], total: count ?? 0 };
}

export async function getJobPublic(
  client: SupabaseLike,
  id: string,
): Promise<any | null> {
  const { data, error } = await client
    .from("jobs")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listTagsPublic(
  client: SupabaseLike,
): Promise<string[]> {
  const { data, error } = await client.from("jobs").select("tags");
  if (error) throw new Error(error.message);
  const set = new Set<string>();
  for (const row of data ?? []) {
    for (const t of (row.tags as string[]) ?? []) set.add(t);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export type JobInput = {
  title: string;
  description?: string | null;
  city?: string | null;
  project_date?: string | null;
  testimonial?: string | null;
  service?: string | null;
  tags?: string[];
  media?: any[];
};

export function normalizeJobInput(input: JobInput): any {
  return {
    title: input.title,
    description: input.description ?? null,
    city: input.city ?? null,
    project_date: input.project_date || null,
    testimonial: input.testimonial ?? null,
    service: input.service ?? null,
    tags: input.tags ?? [],
    media: input.media ?? [],
  };
}
