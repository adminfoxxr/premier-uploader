import { createLink } from "@tanstack/react-router";
import { MapPin, Calendar, Wrench, ArrowUpRight, Images, UserRound } from "lucide-react";
import { motion } from "motion/react";
import type { Job } from "@/lib/types";

function fmtDate(s: string | null) {
  if (!s) return "";
  try {
    return new Date(s).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return s;
  }
}

const MotionLink = createLink(motion.a);

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 24 } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } },
} as const;

export function JobCard({ job }: { job: Job }) {
  const cover = job.media?.[0];
  const mediaCount = job.media?.length ?? 0;
  return (
    <MotionLink
      to="/projects/$id"
      params={{ id: job.id }}
      layout
      variants={cardVariants}
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="group relative block overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-secondary/60 hover:shadow-xl hover:shadow-secondary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        {cover ? (
          cover.type.startsWith("image") ? (
            <img
              src={cover.url}
              alt={job.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          ) : (
            <video src={cover.url} className="h-full w-full object-cover" muted />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary/15 via-muted to-accent/15 text-secondary-strong">
            <Wrench className="h-10 w-10 transition-transform duration-500 group-hover:rotate-[-20deg] group-hover:scale-110" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/70 via-primary/0 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        {mediaCount > 1 && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary/75 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
            <Images className="h-3 w-3" /> {mediaCount}
          </span>
        )}
        <span className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-3 items-center justify-center rounded-full bg-accent text-accent-foreground opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
      <div className="p-4">
        <h3 className="font-heading text-base font-semibold text-foreground line-clamp-1 transition-colors group-hover:text-secondary-strong">
          {job.title}
        </h3>
        {job.service && (
          <p className="mt-1 text-sm font-medium text-secondary-strong">{job.service}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {job.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {job.city}
            </span>
          )}
          {job.project_date && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" /> {fmtDate(job.project_date)}
            </span>
          )}
        </div>
        {job.created_by_email !== undefined && (
          <p className="mt-2 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground">
            <UserRound className="h-3 w-3 shrink-0" />
            <span className="truncate">Created by {job.created_by_email ?? "unknown user"}</span>
          </p>
        )}
        {job.tags && job.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {job.tags.slice(0, 4).map((t) => (
              <span
                key={t}
                className="rounded-full bg-secondary/10 px-2 py-0.5 text-xs text-secondary-foreground ring-1 ring-secondary/20 transition-colors group-hover:bg-secondary/20"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </MotionLink>
  );
}

export function JobRow({ job }: { job: Job }) {
  const cover = job.media?.[0];
  return (
    <MotionLink
      to="/projects/$id"
      params={{ id: job.id }}
      layout
      variants={cardVariants}
      whileHover={{ x: 4 }}
      className="group flex items-center gap-4 border-b border-border p-4 transition-colors last:border-b-0 hover:bg-secondary/5"
    >
      <div className="h-16 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
        {cover && cover.type.startsWith("image") ? (
          <img
            src={cover.url}
            alt={job.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-secondary-strong">
            <Wrench className="h-5 w-5" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-heading font-semibold text-foreground line-clamp-1 transition-colors group-hover:text-secondary-strong">
          {job.title}
        </h3>
        {job.service && <p className="text-sm text-secondary-strong">{job.service}</p>}
        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          {job.city && <span>{job.city}</span>}
          {job.project_date && <span>{fmtDate(job.project_date)}</span>}
        </div>
      </div>
      {job.tags && job.tags.length > 0 && (
        <div className="hidden flex-wrap gap-1 sm:flex">
          {job.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs">
              {t}
            </span>
          ))}
        </div>
      )}
      <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-secondary-strong" />
    </MotionLink>
  );
}
