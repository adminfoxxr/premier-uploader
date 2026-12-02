import { Link } from "@tanstack/react-router";
import { MapPin, Calendar, Wrench } from "lucide-react";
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

export function JobCard({ job, columns = 3 }: { job: Job; columns?: number }) {
  const cover = job.media?.[0];
  return (
    <Link
      to="/projects/$id"
      params={{ id: job.id }}
      className="group block overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-all hover:shadow-md hover:border-secondary"
    >
      <div
        className="aspect-video w-full overflow-hidden bg-muted"
        style={{ gridColumn: `span ${Math.min(columns, 4)}` }}
      >
        {cover ? (
          cover.type.startsWith("image") ? (
            <img
              src={cover.url}
              alt={job.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <video src={cover.url} className="h-full w-full object-cover" muted />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary/20 text-secondary">
            <Wrench className="h-10 w-10" />
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-heading text-base font-semibold text-foreground line-clamp-1">
          {job.title}
        </h3>
        {job.service && <p className="mt-1 text-sm font-medium text-secondary">{job.service}</p>}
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
        {job.tags && job.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {job.tags.slice(0, 4).map((t) => (
              <span
                key={t}
                className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs text-secondary-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

export function JobRow({ job }: { job: Job }) {
  const cover = job.media?.[0];
  return (
    <Link
      to="/projects/$id"
      params={{ id: job.id }}
      className="flex items-center gap-4 border-b border-border p-4 transition-colors hover:bg-accent/40"
    >
      <div className="h-16 w-24 flex-shrink-0 overflow-hidden rounded bg-muted">
        {cover && cover.type.startsWith("image") ? (
          <img
            src={cover.url}
            alt={job.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-secondary">
            <Wrench className="h-5 w-5" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-heading font-semibold text-foreground line-clamp-1">{job.title}</h3>
        {job.service && <p className="text-sm text-secondary">{job.service}</p>}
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
    </Link>
  );
}
