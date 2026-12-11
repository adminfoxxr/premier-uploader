import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, X, Loader2 } from "lucide-react";
import { useFormOptions, FORM_OPTIONS_QUERY_KEY } from "@/lib/use-form-options";
import type { FormOptions } from "@/lib/form-options.server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SERVICE_EXAMPLE, TAG_EXAMPLE } from "@/lib/app-config";

// Edit the shared Services and Tags lists. `save` is the technician or the
// super admin save call.
export function FormOptionsEditor({
  save,
}: {
  save: (options: FormOptions) => Promise<FormOptions>;
}) {
  const qc = useQueryClient();
  const q = useFormOptions();
  const [draft, setDraft] = useState<FormOptions | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (q.data && !draft) setDraft({ services: q.data.services, tags: q.data.tags });
  }, [q.data, draft]);

  if (q.isError) {
    return (
      <p className="text-sm text-destructive">
        Couldn't load the services and tags lists.{" "}
        <button type="button" className="underline" onClick={() => q.refetch()}>
          Try again
        </button>
      </p>
    );
  }
  if (!q.data || !draft) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  const saved = { services: q.data.services, tags: q.data.tags };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const onSave = async () => {
    setSaving(true);
    try {
      const result = await save(draft);
      setDraft(result);
      await qc.invalidateQueries({ queryKey: FORM_OPTIONS_QUERY_KEY });
      toast.success("Services and tags saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the lists.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <ListCard
          title="Services"
          description="Offered in the job form's Service field."
          placeholder={SERVICE_EXAMPLE}
          maxLength={255}
          values={draft.services}
          suggestions={q.data.unlisted.services}
          disabled={saving}
          onChange={(services) => setDraft((d) => d && { ...d, services })}
        />
        <ListCard
          title="Tags"
          description="Offered as one-click tags in the job form."
          placeholder={TAG_EXAMPLE}
          maxLength={60}
          values={draft.tags}
          suggestions={q.data.unlisted.tags}
          disabled={saving}
          onChange={(tags) => setDraft((d) => d && { ...d, tags })}
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="button" onClick={onSave} disabled={!dirty || saving}>
          {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
          Save changes
        </Button>
        {dirty && !saving && (
          <>
            <Button type="button" variant="ghost" onClick={() => setDraft(saved)}>
              Discard
            </Button>
            <span className="text-sm text-muted-foreground">You have unsaved changes.</span>
          </>
        )}
      </div>
    </div>
  );
}

function ListCard({
  title,
  description,
  placeholder,
  maxLength,
  values,
  suggestions,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  placeholder: string;
  maxLength: number;
  values: string[];
  suggestions: string[];
  disabled: boolean;
  onChange: (values: string[]) => void;
}) {
  const [input, setInput] = useState("");
  const has = (v: string) => values.some((x) => x.toLowerCase() === v.toLowerCase());
  const add = (raw: string) => {
    const v = raw.trim().replace(/\s+/g, " ");
    if (!v) return;
    if (!has(v)) onChange([...values, v]);
    setInput("");
  };
  const remaining = suggestions.filter((s) => !has(s));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            aria-label={`Add to ${title}`}
            placeholder={placeholder}
            maxLength={maxLength}
            value={input}
            disabled={disabled}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(input);
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={disabled || !input.trim()}
            onClick={() => add(input)}
          >
            Add
          </Button>
        </div>

        {values.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing in this list yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {values.map((v) => (
              <li
                key={v}
                className="inline-flex items-center gap-1 rounded-full bg-secondary/15 py-1 pl-3 pr-1.5 text-sm text-secondary-foreground"
              >
                {v}
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove ${v}`}
                  onClick={() => onChange(values.filter((x) => x !== v))}
                  className="rounded-full p-0.5 text-muted-foreground hover:bg-background/60 hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {remaining.length > 0 && (
          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                Used on saved jobs, not in the list
              </p>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange([...values, ...remaining])}
                className="text-xs font-medium text-secondary-strong hover:underline"
              >
                Add all
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {remaining.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => add(s)}
                  className="inline-flex items-center gap-0.5 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  <Plus className="h-3 w-3" /> {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
