import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminListChangelogs } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin/changelogs")({
  component: AdminChangelogs,
  head: () => ({
    meta: [{ title: "Changelogs — H2O Detections' Project Archive" }],
  }),
});

function AdminChangelogs() {
  const { adminPasscode } = useAuth();
  const listFn = useServerFn(adminListChangelogs);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-changelogs"],
    queryFn: () => listFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const logs = data ?? [];

  return (
    <div>
      <h2 className="font-heading text-xl font-semibold text-foreground">Changelogs</h2>
      <p className="mt-1 text-sm text-muted-foreground">Read-only history of the app.</p>
      {isLoading ? (
        <div className="mt-4 h-40 animate-pulse rounded-lg bg-muted" />
      ) : logs.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No changelogs.</p>
      ) : (
        <ol className="mt-6 space-y-6 border-l border-border pl-6">
          {logs.map((log) => (
            <li key={log.id} className="relative">
              <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary" />
              <div className="flex items-center gap-2">
                <p className="font-heading font-semibold text-foreground">{log.title}</p>
                {log.version && (
                  <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs text-secondary-foreground">
                    {log.version}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {new Date(log.created_at).toLocaleDateString()}
              </p>
              {log.description && (
                <p className="mt-1 text-sm text-foreground/80">{log.description}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
