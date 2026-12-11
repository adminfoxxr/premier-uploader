import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminListChangelogs } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { fmtDate } from "@/lib/utils";
import { AdminSection, EmptyState, QueryError } from "@/components/admin-ui";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/admin/changelogs")({
  component: AdminChangelogs,
  head: () => ({
    meta: [{ title: pageTitle("Changelogs") }],
  }),
});

function AdminChangelogs() {
  const { adminPasscode } = useAuth();
  const listFn = useServerFn(adminListChangelogs);
  const q = useQuery({
    queryKey: ["admin-changelogs"],
    queryFn: () => listFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const logs = q.data ?? [];

  return (
    <AdminSection title="Changelogs" description="Read-only history of app updates.">
      {q.isError ? (
        <QueryError error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <div className="skeleton-shimmer h-40 rounded-2xl" />
      ) : logs.length === 0 ? (
        <EmptyState>No changelogs yet.</EmptyState>
      ) : (
        <ol className="max-w-3xl space-y-4 border-l-2 border-border pl-6">
          {logs.map((log) => (
            <li key={log.id} className="relative">
              <span className="absolute -left-[33px] top-5 h-4 w-4 rounded-full border-4 border-background bg-secondary-strong" />
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-heading font-semibold text-foreground">{log.title}</p>
                  {log.version && (
                    <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                      {log.version}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {fmtDate(log.created_at)}
                  </span>
                </div>
                {log.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/80">
                    {log.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </AdminSection>
  );
}
