import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Calendar, Wrench, Quote, Pencil } from "lucide-react";
import { getJob } from "@/lib/jobs.functions";
import { PageShell } from "@/components/layout";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/projects/$id/")({
  component: ProjectPage,
  head: () => ({
    meta: [{ title: pageTitle("Project") }],
  }),
});

function fmtDate(s: string | null) {
  if (!s) return "";
  try {
    return new Date(s).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return s;
  }
}

function ProjectPage() {
  const { id } = Route.useParams();
  const { user, isAdmin } = useAuth();
  const getFn = useServerFn(getJob);
  const { data: job, isLoading } = useQuery({
    queryKey: ["job", id],
    queryFn: () => getFn({ data: { id } }),
  });

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl px-4 py-12">
        {isLoading || !job ? (
          <div className="h-96 animate-pulse rounded-lg bg-muted" />
        ) : (
          <div>
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
              ← Back to hub
            </Link>
            {(isAdmin || (user && user.id === job.created_by)) && (
              <div className="mt-3">
                <Button asChild variant="outline" size="sm">
                  <Link to="/projects/$id/edit" params={{ id }}>
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Edit project
                  </Link>
                </Button>
              </div>
            )}
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground">{job.title}</h1>
            {job.service && (
              <p className="mt-1 text-lg font-medium text-secondary-strong">{job.service}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {job.city && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> {job.city}
                </span>
              )}
              {job.project_date && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" /> {fmtDate(job.project_date)}
                </span>
              )}
            </div>

            {job.tags && job.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {job.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-secondary/15 px-3 py-1 text-xs text-secondary-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            {job.description && (
              <div className="mt-8">
                <h2 className="font-heading text-xl font-semibold text-foreground">Description</h2>
                <p className="mt-2 whitespace-pre-line text-foreground/80">{job.description}</p>
              </div>
            )}

            {job.testimonial && (
              <div className="mt-8 rounded-lg border-l-4 border-secondary bg-secondary/5 p-4">
                <Quote className="h-5 w-5 text-secondary-strong" />
                <p className="mt-2 italic text-foreground/80">{job.testimonial}</p>
              </div>
            )}

            {job.media && job.media.length > 0 && (
              <div className="mt-8">
                <h2 className="font-heading text-xl font-semibold text-foreground">Media</h2>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {job.media.map((m, i) =>
                    m.type.startsWith("image") ? (
                      <a
                        key={i}
                        href={m.url}
                        target="_blank"
                        rel="noreferrer"
                        className="overflow-hidden rounded-lg border border-border bg-muted"
                      >
                        <img
                          src={m.url}
                          alt={m.name}
                          loading="lazy"
                          className="aspect-video w-full object-cover"
                        />
                      </a>
                    ) : (
                      <video
                        key={i}
                        src={m.url}
                        controls
                        className="aspect-video w-full rounded-lg border border-border bg-muted"
                      />
                    ),
                  )}
                </div>
              </div>
            )}

            {!job.media?.length && (
              <div className="mt-8 flex items-center justify-center rounded-lg border border-dashed border-border py-16 text-muted-foreground">
                <Wrench className="mr-2 h-5 w-5" /> No media attached
              </div>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
}
