import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getMyProfile } from "@/lib/users.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/dashboard/settings")({
  component: DashboardSettings,
  head: () => ({
    meta: [{ title: "Profile settings — H2O Detections' Project Archive" }],
  }),
});

function DashboardSettings() {
  const profileFn = useServerFn(getMyProfile);
  const { data: profile, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => profileFn(),
  });

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Profile settings</h1>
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
    </div>
  );
}
