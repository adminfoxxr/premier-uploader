import { useEffect, useRef, useState } from "react";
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
} from "@/lib/app-config";
import { useFormOptions } from "@/lib/use-form-options";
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

// A picked file that hasn't been uploaded yet (uploads happen on submit).
type PendingFile = { key: string; file: File; previewUrl: string };

export function ProjectForm({
  initial,
  onSubmit,
  submitting,
  submitLabel,
  showMediaManager = true,
}: {
  initial?: ProjectFormValues;
  /**
   * Called after any new files have been uploaded, with `media` containing
   * them. Return `false` if saving failed: the form then keeps everything and
   * doesn't delete files the user removed.
   */
  onSubmit: (values: ProjectFormValues) => boolean | void | Promise<boolean | void>;
  submitting: boolean;
  submitLabel: string;
  showMediaManager?: boolean;
}) {
  const [values, setValues] = useState<ProjectFormValues>(initial ?? emptyValues());
  const [tagInput, setTagInput] = useState("");
  // Shared lists from Settings → Services & tags.
  const options = useFormOptions().data;
  const serviceOptions = options?.services ?? SERVICE_SUGGESTIONS;
  const tagOptions = options?.tags ?? [];
  const uploadFn = useServerFn(uploadMedia);
  const deleteFn = useServerFn(deleteMedia);
  const fileRef = useRef<HTMLInputElement>(null);
  // Files picked but not uploaded yet, and saved files the user removed
  // (deleted from the media library only once the save succeeds).
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [removed, setRemoved] = useState<MediaItem[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const busy = submitting || progress !== null;

  // Release preview URLs when the form goes away.
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)), []);

  const set = <K extends keyof ProjectFormValues>(key: K, v: ProjectFormValues[K]) =>
    setValues((s) => ({ ...s, [key]: v }));

  const addTag = (t: string) => {
    const clean = t.trim();
    if (!clean) return;
    setValues((s) => (s.tags.includes(clean) ? s : { ...s, tags: [...s.tags, clean] }));
  };

  const removeTag = (t: string) =>
    setValues((s) => ({ ...s, tags: s.tags.filter((x) => x !== t) }));

  const addFiles = (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/"),
    );
    if (list.length === 0) return;
    setPending((p) => [
      ...p,
      ...list.map((file) => ({
        key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removePending = (key: string) =>
    setPending((p) => {
      const item = p.find((x) => x.key === key);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return p.filter((x) => x.key !== key);
    });

  const removeSaved = (idx: number) => {
    const item = values.media[idx];
    if (!item) return;
    if (item.fileId) setRemoved((r) => [...r, item]);
    setValues((s) => ({ ...s, media: s.media.filter((_, i) => i !== idx) }));
  };

  // Upload pending files into Projects/<job name>. Files that upload move into
  // values.media right away, so a retry after a failure doesn't re-upload them.
  const uploadPending = async (): Promise<MediaItem[] | null> => {
    // Reuse the folder the job's files are already in, even if the job has
    // been renamed since; a new job's folder is named after its title.
    const existing = jobFolder(values.media);
    const folder = existing.name ?? values.title.trim();
    const uploaded: MediaItem[] = [];
    // The first upload finds/creates the folder; the rest reuse its id so a
    // batch can't create duplicate folders.
    let folderId: string | undefined = existing.id;
    setProgress({ done: 0, total: pending.length });
    try {
      for (const [i, p] of pending.entries()) {
        const dataUrl = await fileToDataUrl(p.file);
        const res = await uploadFn({
          data: {
            fileName: p.file.name,
            fileType: p.file.type || "application/octet-stream",
            folder,
            ...(folderId ? { folderId } : {}),
            dataUrl,
          },
        });
        folderId = res.folderId;
        uploaded.push(res.item);
        setProgress({ done: i + 1, total: pending.length });
      }
      return uploaded;
    } catch (err) {
      toast.error(
        `${err instanceof Error ? err.message : "Upload failed"}. Nothing was saved — try again.`,
      );
      return null;
    } finally {
      if (uploaded.length > 0) {
        const done = new Set(pending.slice(0, uploaded.length).map((p) => p.key));
        setValues((s) => ({ ...s, media: [...s.media, ...uploaded] }));
        setPending((ps) => {
          ps.filter((p) => done.has(p.key)).forEach((p) => URL.revokeObjectURL(p.previewUrl));
          return ps.filter((p) => !done.has(p.key));
        });
      }
      setProgress(null);
    }
  };

  const handleSubmit = async () => {
    if (busy) return;
    let media = values.media;
    if (pending.length > 0) {
      if (!values.title.trim()) {
        toast.error("Add a job name before saving media.");
        return;
      }
      const uploaded = await uploadPending();
      if (!uploaded) return;
      media = [...media, ...uploaded];
    }
    const ok = await onSubmit({ ...values, media });
    if (ok === false || removed.length === 0) return;
    // Saved: the job no longer references removed files, so delete them now.
    const toDelete = removed;
    setRemoved([]);
    const results = await Promise.allSettled(
      toDelete.map((m) => deleteFn({ data: { fileId: m.fileId! } })),
    );
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed > 0) {
      toast.warning(
        `Saved, but ${failed} removed file(s) couldn't be deleted from the media library.`,
      );
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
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
            {serviceOptions.map((s) => (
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
          {tagOptions
            .filter((t) => !values.tags.includes(t))
            .map((t) => (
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
          <Label htmlFor="media-files">Media</Label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!busy) addFiles(e.dataTransfer.files);
            }}
            className={`rounded-lg border border-dashed p-4 transition-colors ${
              dragging ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              multiple
              disabled={busy}
              onChange={(e) => addFiles(e.target.files)}
              className="hidden"
              id="media-files"
            />
            <label
              htmlFor="media-files"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 py-6 text-center"
            >
              <Upload className="h-6 w-6 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Drag in or click to add photos and videos
              </span>
              <span className="text-xs text-muted-foreground">
                Files upload when you click “{submitLabel}”.
              </span>
            </label>
          </div>
          {(values.media.length > 0 || pending.length > 0) && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {values.media.map((m, i) => (
                <MediaTile
                  key={`saved-${m.fileId ?? m.url}-${i}`}
                  src={m.url}
                  name={m.name}
                  isImage={m.type.startsWith("image")}
                  disabled={busy}
                  onRemove={() => removeSaved(i)}
                />
              ))}
              {pending.map((p) => (
                <MediaTile
                  key={p.key}
                  src={p.previewUrl}
                  name={p.file.name}
                  isImage={p.file.type.startsWith("image")}
                  badge="Not uploaded yet"
                  disabled={busy}
                  onRemove={() => removePending(p.key)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {progress ? (
          <>
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            Uploading {Math.min(progress.done + 1, progress.total)} of {progress.total}…
          </>
        ) : submitting ? (
          "Saving…"
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}

function MediaTile({
  src,
  name,
  isImage,
  badge,
  disabled,
  onRemove,
}: {
  src: string;
  name: string;
  isImage: boolean;
  badge?: string;
  disabled: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-md border border-border bg-muted">
      {isImage ? (
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary/20">
          <FileVideo className="h-6 w-6 text-secondary-strong" />
        </div>
      )}
      {badge && (
        <span className="absolute inset-x-1 bottom-1 truncate rounded bg-background/85 px-1.5 py-0.5 text-center text-[10px] font-medium text-foreground">
          {badge}
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${name}`}
        className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-foreground transition-opacity focus-visible:opacity-100 disabled:hidden sm:opacity-0 sm:group-hover:opacity-100"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

// The media-library folder a job's saved files live in: its id when known,
// otherwise its name from cloudPath ("Projects/<folder>/<file>"), which is
// all that files uploaded before folder ids were stored have.
function jobFolder(media: MediaItem[]): { id?: string; name?: string } {
  const withId = media.find((m) => m.folderId);
  const fromPath = media
    .map((m) => m.cloudPath?.split("/"))
    .find((parts) => parts && parts.length >= 3 && parts[1])?.[1];
  const name = withId?.cloudPath?.split("/")[1] || fromPath;
  return { ...(withId?.folderId ? { id: withId.folderId } : {}), ...(name ? { name } : {}) };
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
