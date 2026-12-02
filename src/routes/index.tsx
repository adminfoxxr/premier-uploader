import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, ArrowUpDown, LayoutGrid, List, ChevronLeft, ChevronRight } from "lucide-react";
import { listJobs, listAllTags } from "@/lib/jobs.functions";
import { PageShell } from "@/components/layout";
import { JobCard, JobRow } from "@/components/job-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HERO_HEADLINE, HERO_ACCENT, INTRO } from "@/lib/app-config";
import type { SortKey, SortDir, ViewMode } from "@/lib/types";

export const Route = createFileRoute("/")({
  component: Hub,
  head: () => ({
    meta: [
      { title: "H2O Detections' Project Archive — Leak Detection" },
      {
        name: "description",
        content:
          "Photos, videos, testimonials and tags from recently completed leak detection work — organized in the sub-account media library.",
      },
    ],
  }),
});

const PAGE_SIZES = [10, 20, 50, 100];

function Hub() {
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("created");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [view, setView] = useState<ViewMode>("grid");
  const [columns, setColumns] = useState(3);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const listJobsFn = useServerFn(listJobs);
  const listTagsFn = useServerFn(listAllTags);

  const jobsQuery = useQuery({
    queryKey: ["jobs", search, tag, sortKey, sortDir, page, pageSize],
    queryFn: () =>
      listJobsFn({
        search: search || undefined,
        tag: tag || undefined,
        sortKey,
        sortDir,
        page,
        pageSize,
      }),
  });

  const tagsQuery = useQuery({
    queryKey: ["tags"],
    queryFn: () => listTagsFn(),
  });

  const { items, total } = jobsQuery.data ?? { items: [], total: 0 };
  const tags = tagsQuery.data ?? [];
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const gridCols = useMemo(
    () =>
      view === "grid"
        ? `grid gap-4 sm:grid-cols-2 lg:grid-cols-${columns}`
        : "",
    [view, columns],
  );

  return (
    <PageShell>
      {/* Hero */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:py-24">
          <h1 className="font-heading text-4xl font-bold leading-tight sm:text-5xl whitespace-pre-line">
            {HERO_HEADLINE.split(HERO_ACCENT)[0]}
            <span className="text-accent">{HERO_ACCENT}</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base text-primary-foreground/80 sm:text-lg">
            {INTRO}
          </p>
        </div>
      </section>

      {/* Controls */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search jobs…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <Select
            value={tag || "all"}
            onValueChange={(v) => {
              setTag(v === "all" ? "" : v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter by tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tags</SelectItem>
              {tags.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={sortKey}
            onValueChange={(v) => setSortKey(v as SortKey)}
          >
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="created">Date created</SelectItem>
              <SelectItem value="date">Project date</SelectItem>
              <SelectItem value="name">Project name</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
            title={sortDir === "asc" ? "Ascending" : "Descending"}
          >
            <ArrowUpDown className={`h-4 w-4 ${sortDir === "asc" ? "rotate-180" : ""}`} />
          </Button>
          <div className="flex items-center gap-1 border border-border rounded-md p-1">
            <Button
              variant={view === "grid" ? "default" : "ghost"}
              size="icon"
              onClick={() => setView("grid")}
              title="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "list" ? "default" : "ghost"}
              size="icon"
              onClick={() => setView("list")}
              title="List view"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
          {view === "grid" && (
            <Select
              value={String(columns)}
              onValueChange={(v) => setColumns(Number(v))}
            >
              <SelectTrigger className="w-[90px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4].map((c) => (
                  <SelectItem key={c} value={String(c)}>
                    {c} col
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              setPageSize(Number(v));
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[90px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Results */}
        {jobsQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-20 text-center">
            <p className="text-muted-foreground">
              Start uploading projects. Your projects will show up below once you
              log your first completed job.
            </p>
          </div>
        ) : view === "grid" ? (
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(${Math.min(columns, 4)}, minmax(0, 1fr))`,
            }}
          >
            {items.map((job) => (
              <JobCard key={job.id} job={job} columns={columns} />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            {items.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > pageSize && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </section>
    </PageShell>
  );
}
