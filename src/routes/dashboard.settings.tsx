import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getMyProfile } from "@/lib/users.functions";
import { updateFormOptions } from "@/lib/form-options.functions";
import { FormOptionsEditor } from "@/components/form-options-editor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/dashboard/settings")({
  component: DashboardSettings,
  head: () => ({
    meta: [{ title: pageTitle("Settings") }],
  }),
});

function DashboardSettings() {
  const profileFn = useServerFn(getMyProfile);
  const saveOptionsFn = useServerFn(updateFormOptions);
  const { data: profile, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => profileFn(),
  });

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Settings</h1>
      <Card className="mt-6 max-w-md">
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading || !profile ? (
            <div className="h-20 animate-pulse rounded bg-muted" />
          ) : (
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium text-foreground">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Role</dt>
                <dd className="font-medium capitalize text-foreground">{profile.role}</dd>
              </div>
            </dl>
          )}
        </CardContent>
      </Card>

      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold text-foreground">Services &amp; tags</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Shared with the whole team: these are offered whenever anyone uploads or edits a job.
        </p>
        <div className="mt-4">
          <FormOptionsEditor save={(data) => saveOptionsFn({ data })} />
        </div>
      </section>
    </div>
  );
}
