import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { listDashboardJobs } from "@/lib/jobs.functions";
import { JobCard } from "@/components/job-card";
import { Button } from "@/components/ui/button";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardIndex,
  head: () => ({
    meta: [{ title: pageTitle("Projects") }],
  }),
});

function DashboardIndex() {
  const listFn = useServerFn(listDashboardJobs);
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-jobs"],
    queryFn: () => listFn({ data: {} }),
  });

  const items = data?.items ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-foreground">All projects</h1>
        <Button asChild>
          <Link to="/upload">
            <Plus className="mr-1 h-4 w-4" /> Upload job
          </Link>
        </Button>
      </div>
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-20 text-center">
          <p className="text-muted-foreground">No jobs have been logged yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
