import { createFileRoute, Outlet } from "@tanstack/react-router";
import { pageTitle } from "@/lib/app-config";

export const Route = createFileRoute("/projects/$id")({
  component: ProjectLayout,
  head: () => ({
    meta: [{ title: pageTitle("Project") }],
  }),
});

function ProjectLayout() {
  return <Outlet />;
}
