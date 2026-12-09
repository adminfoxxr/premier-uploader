// Look up the email of each job's creator (server only, service-role client).

type AdminAuthClient = {
  auth: {
    admin: {
      getUserById: (
        id: string,
      ) => Promise<{ data: { user: { email?: string | null } | null }; error: unknown }>;
    };
  };
};

export async function attachCreatorEmails<T extends { created_by: string | null }>(
  client: AdminAuthClient,
  jobs: T[],
): Promise<(T & { created_by_email: string | null })[]> {
  const ids = [...new Set(jobs.map((j) => j.created_by).filter((id): id is string => !!id))];
  const emails = new Map<string, string | null>();
  await Promise.all(
    ids.map(async (id) => {
      const { data } = await client.auth.admin.getUserById(id);
      emails.set(id, data.user?.email ?? null);
    }),
  );
  return jobs.map((j) => ({
    ...j,
    created_by_email: j.created_by ? (emails.get(j.created_by) ?? null) : null,
  }));
}
