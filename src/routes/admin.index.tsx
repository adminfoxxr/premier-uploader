import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Trash2, Pencil, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { adminListJobs, adminDeleteJob } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { JobCard } from "@/components/job-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminSection, ConfirmButton, EmptyState, QueryError } from "@/components/admin-ui";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/admin/")({
  component: AdminProjects,
  head: () => ({
    meta: [{ title: pageTitle("All projects") }],
  }),
});

const PAGE_SIZE = 20;

function AdminProjects() {
  const { adminPasscode } = useAuth();
  const qc = useQueryClient();
  const listFn = useServerFn(adminListJobs);
  const deleteFn = useServerFn(adminDeleteJob);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const q = useQuery({
    queryKey: ["admin-jobs", search, page],
    queryFn: () =>
      listFn({
        data: { passcode: adminPasscode!, search: search || undefined, page, pageSize: PAGE_SIZE },
      }),
    enabled: !!adminPasscode,
    placeholderData: keepPreviousData,
  });

  const items = q.data?.items ?? [];
  const total = q.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const onDelete = async (id: string) => {
    try {
      await deleteFn({ data: { passcode: adminPasscode!, id } });
      toast.success("Project deleted.");
      // Refresh admin and public lists so the deleted card disappears everywhere
      await qc.invalidateQueries({ queryKey: ["admin-jobs"] });
      qc.invalidateQueries({ queryKey: ["jobs"] });
      if (items.length === 1 && page > 1) setPage((p) => p - 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete the project.");
    }
  };

  return (
    <AdminSection
      title="All projects"
      description={q.data ? `${total} project${total === 1 ? "" : "s"} in the archive` : undefined}
      actions={
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search projects…"
              aria-label="Search projects"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-9 w-56 rounded-xl pl-9"
            />
          </div>
          <Button asChild size="sm" className="h-9 rounded-xl">
            <Link to="/upload">
              <Plus className="mr-1 h-4 w-4" /> New project
            </Link>
          </Button>
        </>
      }
    >
      {q.isError ? (
        <QueryError error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-72 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState>{search ? `No projects match “${search}”.` : "No projects yet."}</EmptyState>
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {items.map((job) => (
              <motion.div
                key={job.id}
                layout
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col gap-2"
              >
                <JobCard job={job} />
                <div className="flex items-center justify-end gap-2">
                  <Button asChild size="sm" variant="outline" className="rounded-lg">
                    <Link to="/projects/$id/edit" params={{ id: job.id }}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                    </Link>
                  </Button>
                  <ConfirmButton
                    size="sm"
                    variant="outline"
                    className="rounded-lg text-red-700 hover:bg-destructive/10 hover:text-red-800"
                    title="Delete this project?"
                    description={`“${job.title}” and its details will be permanently removed. This can't be undone.`}
                    onConfirm={() => onDelete(job.id)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                  </ConfirmButton>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {total > PAGE_SIZE && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-sm text-muted-foreground">
            Page <span className="font-semibold text-foreground">{page}</span> of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </AdminSection>
  );
}
