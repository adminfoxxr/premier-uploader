import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { adminGetSettings, adminUpdateSetting } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth-context";
import { MEDIA_STORAGE_URL } from "@/lib/app-config";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
  head: () => ({
    meta: [{ title: "Settings — H2O Detections' Project Archive" }],
  }),
});

function AdminSettings() {
  const { adminPasscode } = useAuth();
  const qc = useQueryClient();
  const getFn = useServerFn(adminGetSettings);
  const updateFn = useServerFn(adminUpdateSetting);
  const [target, setTarget] = useState("cloud");

  const { data } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => getFn({ data: { passcode: adminPasscode! } }),
    enabled: !!adminPasscode,
  });

  useEffect(() => {
    if (data?.["upload_target"]) setTarget(data["upload_target"]);
  }, [data]);

  const save = async (value: string) => {
    setTarget(value);
    try {
      await updateFn({
        data: { passcode: adminPasscode!, key: "upload_target", value },
      });
      toast.success("Setting saved.");
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="max-w-lg">
      <h2 className="font-heading text-xl font-semibold text-foreground">Settings</h2>
      <div className="mt-6 space-y-4">
        <Label>Upload target</Label>
        <RadioGroup value={target} onValueChange={save} className="space-y-3">
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
              target === "cloud" ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            <RadioGroupItem value="cloud" className="mt-1" />
            <div>
              <p className="font-medium text-foreground">Cloud storage</p>
              <p className="text-sm text-muted-foreground">
                Files are stored in the Cloud storage bucket.
              </p>
              {target === "cloud" && (
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs text-primary hover:underline"
                  onClick={(e) => e.preventDefault()}
                >
                  Open Cloud storage in More → Cloud
                </a>
              )}
            </div>
          </label>
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
              target === "ghl" ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            <RadioGroupItem value="ghl" className="mt-1" />
            <div>
              <p className="font-medium text-foreground">Sub-account media storage</p>
              <p className="text-sm text-muted-foreground">
                Files upload into the Projects folder of the media library.
              </p>
              {target === "ghl" && (
                <a
                  href={MEDIA_STORAGE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs text-primary hover:underline"
                >
                  {MEDIA_STORAGE_URL}
                </a>
              )}
            </div>
          </label>
        </RadioGroup>
      </div>
    </div>
  );
}
