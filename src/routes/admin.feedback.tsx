import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { adminListFeedback, adminDeleteFeedback } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/admin/feedback")({
  component: AdminFeedback,
  head: () => ({
    meta: [{ title: "Feedback — H2O Detections' Project Archive" }],
  }),
});

function AdminFeedback() {
  const { adminPasscode } = useAuth();
  const qc = useQueryClient();
  const listFn = useServerFn(adminListFeedback);
  const deleteFn = useServerFn(adminDeleteFeedback);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-feedback"],
    queryFn: () => listFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  const feedback = data ?? [];

  const onDelete = async (id: string) => {
    try {
      await deleteFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Deleted.");
      qc.invalidateQueries({ queryKey: ["admin-feedback"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div>
      <h2 className="font-heading text-xl font-semibold text-foreground">Feedback</h2>
      {isLoading ? (
        <div className="mt-4 h-40 animate-pulse rounded-lg bg-muted" />
      ) : feedback.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No feedback yet.</p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Date</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedback.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>{f.name ?? "—"}</TableCell>
                  <TableCell className="text-sm">{f.email ?? "—"}</TableCell>
                  <TableCell>{f.category ?? "—"}</TableCell>
                  <TableCell className="max-w-xs text-sm">{f.message ?? ""}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(f.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => onDelete(f.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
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
