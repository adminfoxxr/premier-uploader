import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Pencil } from "lucide-react";
import { adminListJobs, adminDeleteJob } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { JobCard } from "@/components/job-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/")({
  component: AdminProjects,
  head: () => ({
    meta: [{ title: "All projects — H2O Detections' Project Archive" }],
  }),
});

function AdminProjects() {
  const { adminPasscode } = useAuth();
  const listFn = useServerFn(adminListJobs);
  const deleteFn = useServerFn(adminDeleteJob);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-jobs", search, page],
    queryFn: () =>
      listFn({
        data: { passcode: adminPasscode!, search: search || undefined, page },
      }),
    enabled: !!adminPasscode,
  });

  const items = data?.items ?? [];

  const onDelete = async (id: string) => {
    if (!confirm("Delete this project?")) return;
    try {
      await deleteFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Project deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-semibold text-foreground">All projects</h2>
        <Input
          placeholder="Search…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
      </div>
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-muted-foreground">No projects found.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((job) => (
            <div key={job.id} className="relative">
              <JobCard job={job} />
              <div className="absolute right-2 top-2 flex gap-1">
                <Button asChild size="icon" variant="secondary" className="h-8 w-8">
                  <Link to="/projects/$id/edit" params={{ id: job.id }}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Link>
                </Button>
                <Button
                  size="icon"
                  variant="destructive"
                  className="h-8 w-8"
                  onClick={() => onDelete(job.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-6">
        <Button asChild>
          <Link to="/upload">
            <Plus className="mr-1 h-4 w-4" /> New project
          </Link>
        </Button>
      </div>
    </div>
  );
}
