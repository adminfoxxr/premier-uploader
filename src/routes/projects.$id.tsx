import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/projects/$id")({
  component: ProjectLayout,
  head: () => ({
    meta: [{ title: "Project — H2O Detections' Project Archive" }],
  }),
});

function ProjectLayout() {
  return <Outlet />;
}
