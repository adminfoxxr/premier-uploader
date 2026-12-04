import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import {
  Search,
  ArrowDownWideNarrow,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  X,
  Tag,
  Droplet,
  Plus,
  ArrowDown,
} from "lucide-react";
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
import { HERO_HEADLINE, HERO_ACCENT, INTRO, INDUSTRY } from "@/lib/app-config";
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
        data: {
          search: search || undefined,
          tag: tag || undefined,
          sortKey,
          sortDir,
          page,
          pageSize,
        },
      }),
    // Keep the current results on screen while a new search/filter loads
    placeholderData: keepPreviousData,
  });

  const tagsQuery = useQuery({
    queryKey: ["tags"],
    queryFn: () => listTagsFn(),
  });

  const { items, total } = jobsQuery.data ?? { items: [], total: 0 };
  const tags = tagsQuery.data ?? [];
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <PageShell>
      <Hero total={total} />

      {/* Controls */}
      <section id="projects" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5, ease: "easeOut" }}
          className="mb-8 rounded-2xl border border-border bg-card/80 p-3 shadow-sm backdrop-blur sm:p-4"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="group relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-secondary-strong" />
              <Input
                placeholder="Search jobs…"
                aria-label="Search jobs"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl pl-9 transition-shadow focus-visible:shadow-md focus-visible:shadow-secondary/15"
              />
              <AnimatePresence>
                {search && (
                  <motion.button
                    type="button"
                    aria-label="Clear search"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    whileTap={{ scale: 0.85 }}
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
            <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
              <SelectTrigger className="h-10 w-[160px] rounded-xl" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created">Date created</SelectItem>
                <SelectItem value="date">Project date</SelectItem>
                <SelectItem value="name">Project name</SelectItem>
              </SelectContent>
            </Select>
            <motion.div whileTap={{ scale: 0.9 }}>
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 rounded-xl"
                onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                title={sortDir === "asc" ? "Ascending" : "Descending"}
                aria-label={sortDir === "asc" ? "Sort ascending" : "Sort descending"}
              >
                <motion.span
                  animate={{ rotate: sortDir === "asc" ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="flex"
                >
                  <ArrowDownWideNarrow className="h-4 w-4" />
                </motion.span>
              </Button>
            </motion.div>
            <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/50 p-1">
              {(
                [
                  ["grid", LayoutGrid, "Grid view"],
                  ["list", List, "List view"],
                ] as const
              ).map(([mode, Icon, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  title={label}
                  aria-label={label}
                  aria-pressed={view === mode}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                    view === mode
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {view === mode && (
                    <motion.span
                      layoutId="view-pill"
                      className="absolute inset-0 rounded-lg bg-primary shadow"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon className="relative h-4 w-4" />
                </button>
              ))}
            </div>
            {view === "grid" && (
              <Select value={String(columns)} onValueChange={(v) => setColumns(Number(v))}>
                <SelectTrigger
                  className="hidden h-10 w-[90px] rounded-xl lg:flex"
                  aria-label="Columns"
                >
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
              <SelectTrigger className="h-10 w-[90px] rounded-xl" aria-label="Per page">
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

          {/* Quick tag filters */}
          {tags.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <Tag className="h-3.5 w-3.5 text-muted-foreground" />
              {["", ...tags].map((t) => {
                const active = tag === t;
                return (
                  <motion.button
                    key={t || "all"}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    aria-pressed={active}
                    onClick={() => {
                      setTag(t);
                      setPage(1);
                    }}
                    className={`relative rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "text-secondary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-secondary/15 hover:text-foreground"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="tag-pill"
                        className="absolute inset-0 rounded-full bg-secondary"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative">{t || "All"}</span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Results */}
        {jobsQuery.isLoading ? (
          <div className={`grid gap-6 ${GRID_COLS[3]}`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="skeleton-shimmer aspect-video" />
                <div className="space-y-2 p-4">
                  <div className="skeleton-shimmer h-4 w-2/3 rounded" />
                  <div className="skeleton-shimmer h-3 w-1/3 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState filtered={!!(search || tag)} />
        ) : (
          <motion.div
            key={`${view}-${page}`}
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.06 } } }}
            className={
              view === "grid"
                ? `grid gap-6 ${GRID_COLS[columns]}`
                : "overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            }
          >
            <AnimatePresence mode="popLayout">
              {items.map((job) =>
                view === "grid" ? (
                  <JobCard key={job.id} job={job} />
                ) : (
                  <JobRow key={job.id} job={job} />
                ),
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Pagination */}
        {total > pageSize && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <motion.div whileTap={{ scale: 0.94 }}>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
            </motion.div>
            <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
              Page{" "}
              <motion.span
                key={page}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-block font-semibold text-foreground"
              >
                {page}
              </motion.span>{" "}
              of {totalPages}
            </span>
            <motion.div whileTap={{ scale: 0.94 }}>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </motion.div>
          </div>
        )}
      </section>
    </PageShell>
  );
}

// Static class strings so Tailwind can see them; collapses on small screens
const GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
};

const word = {
  hidden: { opacity: 0, y: 24, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: "easeOut" } },
} as const;

function Hero({ total }: { total: number }) {
  const before = HERO_HEADLINE.split(HERO_ACCENT)[0] ?? "";
  return (
    <section className="on-dark relative isolate overflow-hidden bg-primary text-primary-foreground">
      {/* Ambient water glow */}
      <motion.div
        aria-hidden
        className="absolute -left-32 -top-32 -z-10 h-96 w-96 rounded-full bg-secondary/30 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-40 right-0 -z-10 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-3xl"
        animate={{ x: [0, -50, 0], y: [0, -20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]"
      />

      {/* Ripple rings — "leak found" pulse */}
      <div
        aria-hidden
        className="absolute right-[12%] top-1/2 -z-10 hidden -translate-y-1/2 lg:block"
      >
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-secondary/50"
            initial={{ scale: 0.4, opacity: 0.8 }}
            animate={{ scale: 2.6, opacity: 0 }}
            transition={{ duration: 3.6, repeat: Infinity, delay: i * 1.2, ease: "easeOut" }}
          />
        ))}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-secondary to-sky-300 text-primary shadow-2xl shadow-secondary/40"
        >
          <Droplet className="h-12 w-12" fill="currentColor" />
        </motion.div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-16 sm:pb-32 sm:pt-24">
        <motion.span
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-primary-foreground/80 backdrop-blur"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          {INDUSTRY} project archive
        </motion.span>

        <motion.h1
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } }}
          className="mt-6 max-w-3xl font-heading text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl"
        >
          {before
            .trim()
            .split(" ")
            .map((w, i) => (
              <motion.span key={i} variants={word} className="mr-[0.25em] inline-block">
                {w}
              </motion.span>
            ))}
          <br />
          <motion.span variants={word} className="relative inline-block text-accent">
            {HERO_ACCENT}
            <motion.svg
              aria-hidden
              viewBox="0 0 300 12"
              preserveAspectRatio="none"
              className="absolute -bottom-2 left-0 h-3 w-full"
            >
              <motion.path
                d="M2 8 C 60 2, 120 12, 180 6 S 280 4, 298 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.8, duration: 0.9, ease: "easeInOut" }}
              />
            </motion.svg>
          </motion.span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mt-8 max-w-2xl text-base text-primary-foreground/75 sm:text-lg"
        >
          {INTRO}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.5 }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}>
            <Button
              asChild
              size="lg"
              className="rounded-full bg-accent px-6 text-accent-foreground shadow-lg shadow-accent/30 hover:bg-accent/90"
            >
              <Link to="/upload">
                <Plus className="mr-1 h-4 w-4" /> Upload a job
              </Link>
            </Button>
          </motion.div>
          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="group rounded-full border-white/25 bg-white/5 px-6 text-primary-foreground hover:bg-white/10 hover:text-white"
            >
              <a href="#projects">
                Browse projects
                <ArrowDown className="ml-1 h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              </a>
            </Button>
          </motion.div>
          {total > 0 && (
            <span className="ml-1 text-sm text-primary-foreground/70">
              <span className="font-heading text-lg font-bold text-white">{total}</span> projects on
              record
            </span>
          )}
        </motion.div>
      </div>

      {/* Wave divider */}
      <svg
        aria-hidden
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-12 w-full text-background sm:h-16"
      >
        <path
          fill="currentColor"
          d="M0,48 C240,80 480,16 720,32 C960,48 1200,80 1440,40 L1440,80 L0,80 Z"
        />
      </svg>
    </section>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-20 text-center"
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary/10 text-secondary-strong"
      >
        <Droplet className="h-8 w-8" />
      </motion.div>
      <p className="max-w-md text-muted-foreground">
        {filtered
          ? "No projects match those filters. Try a different search or tag."
          : "Start uploading projects. Your projects will show up below once you log your first completed job."}
      </p>
      {!filtered && (
        <Button asChild className="mt-6 rounded-full">
          <Link to="/upload">
            <Plus className="mr-1 h-4 w-4" /> Upload your first job
          </Link>
        </Button>
      )}
    </motion.div>
  );
}
