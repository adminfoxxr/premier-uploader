import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Cloud, FolderOpen, ExternalLink, Check } from "lucide-react";
import {
  adminGetSettings,
  adminUpdateSetting,
  adminUpdateFormOptions,
} from "@/lib/admin.functions";
import { FormOptionsEditor } from "@/components/form-options-editor";
import { useAuth } from "@/lib/auth-context";
import { MEDIA_STORAGE_URL } from "@/lib/app-config";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { AdminSection, QueryError } from "@/components/admin-ui";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
  head: () => ({
    meta: [{ title: "Settings — H2O Detections' Project Archive" }],
  }),
});

const OPTIONS = [
  {
    value: "cloud",
    title: "Cloud storage",
    body: "Files are stored in the app's Cloud storage bucket.",
    icon: Cloud,
  },
  {
    value: "ghl",
    title: "Sub-account media storage",
    body: "Files upload into the Projects folder of the sub-account media library.",
    icon: FolderOpen,
  },
] as const;

function AdminSettings() {
  const { adminPasscode } = useAuth();
  const qc = useQueryClient();
  const getFn = useServerFn(adminGetSettings);
  const updateFn = useServerFn(adminUpdateSetting);
  const saveOptionsFn = useServerFn(adminUpdateFormOptions);
  const [target, setTarget] = useState("cloud");
  const [saving, setSaving] = useState(false);

  const q = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => getFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  useEffect(() => {
    if (q.data?.["upload_target"]) setTarget(q.data["upload_target"]);
  }, [q.data]);

  const save = async (value: string) => {
    const previous = target;
    setTarget(value);
    setSaving(true);
    try {
      await updateFn({ data: { passcode: adminPasscode!, key: "upload_target", value } });
      toast.success("Upload target saved.");
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (err) {
      setTarget(previous); // don't show a choice that wasn't saved
      toast.error(err instanceof Error ? err.message : "Couldn't save the setting.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminSection
        title="Settings"
        description="Choose where uploaded photos and videos are stored."
      >
        {q.isError ? (
          <QueryError error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <div className="max-w-xl space-y-3">
            <div className="skeleton-shimmer h-24 rounded-2xl" />
            <div className="skeleton-shimmer h-24 rounded-2xl" />
          </div>
        ) : (
          <RadioGroup
            value={target}
            onValueChange={save}
            disabled={saving}
            aria-label="Upload target"
            className="max-w-xl space-y-3"
          >
            {OPTIONS.map((o) => {
              const active = target === o.value;
              return (
                <label
                  key={o.value}
                  className={`flex cursor-pointer items-start gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-all hover:border-secondary-strong/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                    active
                      ? "border-secondary-strong ring-1 ring-secondary-strong"
                      : "border-border"
                  }`}
                >
                  <RadioGroupItem value={o.value} className="mt-1" />
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <o.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium text-foreground">
                      {o.title}
                      {active && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-secondary/15 px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                          <Check className="h-3 w-3" /> Active
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{o.body}</p>
                    {active && o.value === "ghl" && (
                      <a
                        href={MEDIA_STORAGE_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-secondary-strong hover:underline"
                      >
                        Open media library <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </label>
              );
            })}
          </RadioGroup>
        )}
      </AdminSection>
      <div className="mt-10">
        <AdminSection
          title="Services & tags"
          description="Shared with the whole team: these are offered whenever anyone uploads or edits a job."
        >
          <FormOptionsEditor
            save={(options) => saveOptionsFn({ data: { passcode: adminPasscode!, ...options } })}
          />
        </AdminSection>
      </div>
    </>
  );
}
