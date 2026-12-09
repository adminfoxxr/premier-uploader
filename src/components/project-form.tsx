import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Upload, X, FileVideo, FileImage, Loader2 } from "lucide-react";
import { uploadMedia, deleteMedia } from "@/lib/media.functions";
import {
  JOB_NAME_PLACE,
  SERVICE_SUGGESTIONS,
  CITY_PLACE,
  DESC_PLACE,
  TESTIMONIAL_PLACE,
  TAG_SUGGESTIONS,
} from "@/lib/app-config";
import type { MediaItem, Job } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ProjectFormValues = {
  title: string;
  service: string;
  city: string;
  project_date: string;
  description: string;
  testimonial: string;
  tags: string[];
  media: MediaItem[];
};

export function projectToValues(job: Job): ProjectFormValues {
  return {
    title: job.title ?? "",
    service: job.service ?? "",
    city: job.city ?? "",
    project_date: job.project_date ?? "",
    description: job.description ?? "",
    testimonial: job.testimonial ?? "",
    tags: job.tags ?? [],
    media: job.media ?? [],
  };
}

function emptyValues(): ProjectFormValues {
  return {
    title: "",
    service: "",
    city: "",
    project_date: "",
    description: "",
    testimonial: "",
    tags: [],
    media: [],
  };
}

export function ProjectForm({
  initial,
  onSubmit,
  submitting,
  submitLabel,
  showMediaManager = true,
}: {
  initial?: ProjectFormValues;
  onSubmit: (values: ProjectFormValues) => void | Promise<void>;
  submitting: boolean;
  submitLabel: string;
  showMediaManager?: boolean;
}) {
  const [values, setValues] = useState<ProjectFormValues>(initial ?? emptyValues());
  const [tagInput, setTagInput] = useState("");
  const uploadFn = useServerFn(uploadMedia);
  const deleteFn = useServerFn(deleteMedia);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const set = <K extends keyof ProjectFormValues>(key: K, v: ProjectFormValues[K]) =>
    setValues((s) => ({ ...s, [key]: v }));

  const addTag = (t: string) => {
    const clean = t.trim();
    if (!clean) return;
    setValues((s) => (s.tags.includes(clean) ? s : { ...s, tags: [...s.tags, clean] }));
  };

  const removeTag = (t: string) =>
    setValues((s) => ({ ...s, tags: s.tags.filter((x) => x !== t) }));

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!values.title.trim()) {
      toast.error("Add a job name before uploading media.");
      return;
    }
    setUploading(true);
    try {
      const folder = values.title.trim();
      const added: MediaItem[] = [];
      // The first upload finds/creates the job's folder; the rest reuse its id
      // so a batch can't create duplicate folders.
      let folderId: string | undefined;
      try {
        for (const file of Array.from(files)) {
          const dataUrl = await fileToDataUrl(file);
          const res = await uploadFn({
            data: {
              fileName: file.name,
              fileType: file.type || "application/octet-stream",
              folder,
              ...(folderId ? { folderId } : {}),
              dataUrl,
            },
          });
          folderId = res.folderId;
          added.push(res.item);
        }
      } finally {
        // Keep the files that did upload, even if a later one failed.
        if (added.length > 0) setValues((s) => ({ ...s, media: [...s.media, ...added] }));
      }
      toast.success(`Uploaded ${added.length} file(s).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeMedia = async (idx: number) => {
    const item = values.media[idx];
    if (!item) return;
    if (item.fileId) {
      try {
        await deleteFn({ data: { fileId: item.fileId } });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Delete failed");
        return;
      }
    }
    setValues((s) => ({
      ...s,
      media: s.media.filter((_, i) => i !== idx),
    }));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(values);
      }}
      className="space-y-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="title">Job name</Label>
          <Input
            id="title"
            placeholder={JOB_NAME_PLACE}
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="service">Service</Label>
          <Input
            id="service"
            list="service-suggestions"
            placeholder="Select or type a service"
            value={values.service}
            onChange={(e) => set("service", e.target.value)}
          />
          <datalist id="service-suggestions">
            {SERVICE_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            placeholder={CITY_PLACE}
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="project_date">Project date</Label>
          <Input
            id="project_date"
            type="date"
            value={values.project_date}
            onChange={(e) => set("project_date", e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={3}
          placeholder={DESC_PLACE}
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="testimonial">Testimonial</Label>
        <Textarea
          id="testimonial"
          rows={2}
          placeholder={TESTIMONIAL_PLACE}
          value={values.testimonial}
          onChange={(e) => set("testimonial", e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Tags</Label>
        <div className="flex flex-wrap gap-2">
          {values.tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-1 text-xs text-secondary-foreground"
            >
              {t}
              <button
                type="button"
                onClick={() => removeTag(t)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Add a tag…"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag(tagInput);
                setTagInput("");
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              addTag(tagInput);
              setTagInput("");
            }}
          >
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TAG_SUGGESTIONS.filter((t) => !values.tags.includes(t)).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => addTag(t)}
              className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-accent"
            >
              + {t}
            </button>
          ))}
        </div>
      </div>

      {showMediaManager && (
        <div className="space-y-2">
          <Label>Media</Label>
          <div className="rounded-lg border border-dashed border-border p-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(e) => onFiles(e.target.files)}
              className="hidden"
              id="media-files"
            />
            <label
              htmlFor="media-files"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 py-6 text-center"
            >
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              ) : (
                <Upload className="h-6 w-6 text-muted-foreground" />
              )}
              <span className="text-sm text-muted-foreground">
                {uploading ? "Uploading…" : "Drag in or click to add photos and videos"}
              </span>
            </label>
          </div>
          {values.media.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {values.media.map((m, i) => (
                <div
                  key={i}
                  className="group relative aspect-square overflow-hidden rounded-md border border-border bg-muted"
                >
                  {m.type.startsWith("image") ? (
                    <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-secondary/20">
                      <FileVideo className="h-6 w-6 text-secondary-strong" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeMedia(i)}
                    className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-foreground opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Button type="submit" disabled={submitting || uploading} className="w-full sm:w-auto">
        {submitting ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export { FileImage };
