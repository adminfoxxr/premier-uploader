import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { adminListErrorLogs } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { fmtDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AdminCard,
  AdminSection,
  EmptyState,
  QueryError,
  TableSkeleton,
} from "@/components/admin-ui";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/admin/error-logs")({
  component: AdminErrorLogs,
  head: () => ({
    meta: [{ title: pageTitle("Error logs") }],
  }),
});

function AdminErrorLogs() {
  const { adminPasscode } = useAuth();
  const listFn = useServerFn(adminListErrorLogs);
  const q = useQuery({
    queryKey: ["admin-error-logs"],
    queryFn: () => listFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const logs = q.data ?? [];

  return (
    <AdminSection
      title="Error logs"
      description="Read-only record of errors captured in the app."
      actions={
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          disabled={q.isFetching}
          onClick={() => q.refetch()}
        >
          <RefreshCw className={`mr-1 h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} /> Refresh
        </Button>
      }
    >
      {q.isError ? (
        <QueryError error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <TableSkeleton />
      ) : logs.length === 0 ? (
        <EmptyState>No errors logged.</EmptyState>
      ) : (
        <AdminCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Severity</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => {
                const severity = log.severity ?? "error";
                return (
                  <TableRow key={log.id} className="align-top">
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          severity === "error"
                            ? "bg-destructive/10 text-red-800"
                            : "bg-secondary/15 text-secondary-foreground"
                        }`}
                      >
                        {severity}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.route ?? "—"}</TableCell>
                    <TableCell className="min-w-[16rem] max-w-xl break-words text-sm">
                      {log.message ?? ""}
                      {log.stack && (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs text-secondary-strong">
                            Stack trace
                          </summary>
                          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-2 text-xs text-foreground">
                            {log.stack}
                          </pre>
                        </details>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {fmtDate(log.created_at, true)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </AdminCard>
      )}
    </AdminSection>
  );
}
