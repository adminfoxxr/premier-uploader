import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminListErrorLogs } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/admin/error-logs")({
  component: AdminErrorLogs,
  head: () => ({
    meta: [{ title: "Error logs — H2O Detections' Project Archive" }],
  }),
});

function AdminErrorLogs() {
  const { adminPasscode } = useAuth();
  const listFn = useServerFn(adminListErrorLogs);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-error-logs"],
    queryFn: () => listFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const logs = data ?? [];

  return (
    <div>
      <h2 className="font-heading text-xl font-semibold text-foreground">Error logs</h2>
      <p className="mt-1 text-sm text-muted-foreground">Read-only.</p>
      {isLoading ? (
        <div className="mt-4 h-40 animate-pulse rounded-lg bg-muted" />
      ) : logs.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No errors logged.</p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-lg border border-border">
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
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        log.severity === "error"
                          ? "bg-destructive/15 text-destructive"
                          : "bg-secondary/15 text-secondary-foreground"
                      }`}
                    >
                      {log.severity ?? "error"}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{log.route ?? "—"}</TableCell>
                  <TableCell className="max-w-md text-sm">{log.message ?? ""}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(log.created_at).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
