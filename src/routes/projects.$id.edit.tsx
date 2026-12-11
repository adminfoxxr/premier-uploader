import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { getJob, updateJob } from "@/lib/jobs.functions";
import { ProjectForm, projectToValues, type ProjectFormValues } from "@/components/project-form";
import { PageShell } from "@/components/layout";
import { useAuth } from "@/lib/auth-context";
import { SignInRequired } from "@/components/sign-in-required";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/projects/$id/edit")({
  component: EditProjectPage,
  ssr: false,
  head: () => ({
    meta: [{ title: pageTitle("Edit project") }],
  }),
});

function EditProjectPage() {
  const { id } = Route.useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const getFn = useServerFn(getJob);
  const updateFn = useServerFn(updateJob);
  const [submitting, setSubmitting] = useState(false);

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", id],
    queryFn: () => getFn({ data: { id } }),
  });

  if (!user && !isAdmin) {
    return <SignInRequired message="You need a technician account to edit projects." />;
  }

  if (isLoading || !job) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-12">
          <div className="h-96 animate-pulse rounded-lg bg-muted" />
        </div>
      </PageShell>
    );
  }

  // Everyone can view every project, but only its creator can change it.
  if (!isAdmin && job.created_by !== user?.id) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-12 text-center">
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Can't edit this project
          </h1>
          <p className="mt-2 text-muted-foreground">
            Only the technician who created this project can edit it.
          </p>
        </div>
      </PageShell>
    );
  }

  const onSubmit = async (values: ProjectFormValues) => {
    setSubmitting(true);
    try {
      await updateFn({
        data: {
          id,
          patch: {
            title: values.title,
            description: values.description || null,
            city: values.city || null,
            project_date: values.project_date || null,
            testimonial: values.testimonial || null,
            service: values.service || null,
            tags: values.tags,
            media: values.media,
          },
        },
      });
      toast.success("Project updated!");
      navigate({ to: "/projects/$id", params: { id } });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-heading text-3xl font-bold text-foreground">Edit project</h1>
        <p className="mt-2 text-muted-foreground">{job.title}</p>
        <div className="mt-8">
          <ProjectForm
            initial={projectToValues(job)}
            onSubmit={onSubmit}
            submitting={submitting}
            submitLabel="Save changes"
          />
        </div>
      </div>
    </PageShell>
  );
}
