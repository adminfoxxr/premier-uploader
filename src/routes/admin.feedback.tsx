import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { adminListFeedback, adminDeleteFeedback } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { fmtDate } from "@/lib/utils";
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
  ConfirmButton,
  EmptyState,
  QueryError,
  TableSkeleton,
} from "@/components/admin-ui";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/admin/feedback")({
  component: AdminFeedback,
  head: () => ({
    meta: [{ title: pageTitle("Feedback") }],
  }),
});

function AdminFeedback() {
  const { adminPasscode } = useAuth();
  const qc = useQueryClient();
  const listFn = useServerFn(adminListFeedback);
  const deleteFn = useServerFn(adminDeleteFeedback);

  const q = useQuery({
    queryKey: ["admin-feedback"],
    queryFn: () => listFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const feedback = q.data ?? [];

  const onDelete = async (id: string) => {
    try {
      await deleteFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Feedback deleted.");
      await qc.invalidateQueries({ queryKey: ["admin-feedback"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete the feedback.");
    }
  };

  return (
    <AdminSection
      title="Feedback"
      description={
        q.data ? `${feedback.length} message${feedback.length === 1 ? "" : "s"}` : undefined
      }
    >
      {q.isError ? (
        <QueryError error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <TableSkeleton />
      ) : feedback.length === 0 ? (
        <EmptyState>No feedback yet.</EmptyState>
      ) : (
        <AdminCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>From</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedback.map((f) => (
                <TableRow key={f.id} className="align-top">
                  <TableCell>
                    <p className="font-medium text-foreground">{f.name || "Anonymous"}</p>
                    {f.email && (
                      <a
                        href={`mailto:${f.email}`}
                        className="text-sm text-secondary-strong underline-offset-2 hover:underline"
                      >
                        {f.email}
                      </a>
                    )}
                  </TableCell>
                  <TableCell>
                    {f.category ? (
                      <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs font-medium capitalize text-secondary-foreground">
                        {f.category}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="min-w-[16rem] max-w-md whitespace-pre-wrap break-words text-sm">
                    {f.message ?? ""}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {fmtDate(f.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <ConfirmButton
                      variant="ghost"
                      size="sm"
                      aria-label="Delete feedback"
                      className="text-red-700 hover:bg-destructive/10 hover:text-red-800"
                      title="Delete this feedback?"
                      description="This message will be permanently removed."
                      onConfirm={() => onDelete(f.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </ConfirmButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AdminCard>
      )}
    </AdminSection>
  );
}
