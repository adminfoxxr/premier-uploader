import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { createJob } from "@/lib/jobs.functions";
import { ProjectForm, type ProjectFormValues } from "@/components/project-form";
import { PageShell } from "@/components/layout";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/upload")({
  component: UploadPage,
  ssr: false,
  head: () => ({
    meta: [{ title: "Upload job — H2O Detections' Project Archive" }],
  }),
});

function UploadPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const createFn = useServerFn(createJob);
  const [submitting, setSubmitting] = useState(false);

  if (!user && !isAdmin) {
    return (
      <PageShell>
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <h1 className="font-heading text-2xl font-bold text-foreground">Sign in required</h1>
          <p className="mt-2 text-muted-foreground">
            You need a technician account to upload jobs.
          </p>
        </div>
      </PageShell>
    );
  }

  const onSubmit = async (values: ProjectFormValues) => {
    setSubmitting(true);
    try {
      const job = await createFn({
        data: {
          title: values.title,
          description: values.description || null,
          city: values.city || null,
          project_date: values.project_date || null,
          testimonial: values.testimonial || null,
          service: values.service || null,
          tags: values.tags,
          media: values.media,
        },
      });
      toast.success("Job created!");
      navigate({ to: "/projects/$id", params: { id: (job as any).id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create job");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-heading text-3xl font-bold text-foreground">Upload job</h1>
        <p className="mt-2 text-muted-foreground">
          Log a completed job. Media uploads into the Projects folder.
        </p>
        <div className="mt-8">
          <ProjectForm onSubmit={onSubmit} submitting={submitting} submitLabel="Create job" />
        </div>
      </div>
    </PageShell>
  );
}
