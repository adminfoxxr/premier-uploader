import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { submitFeedback } from "@/lib/feedback.functions";
import { PageShell } from "@/components/layout";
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
import { INDUSTRY, TAG_SUGGESTIONS } from "@/lib/app-config";

export const Route = createFileRoute("/how-to-use")({
  component: HowToUse,
  head: () => ({
    meta: [
      { title: "How to use — H2O Detections' Project Archive" },
      { name: "description", content: "How technicians log a completed job." },
    ],
  }),
});

const STEPS = [
  "Sign in with your technician account (super admin must invite you first).",
  'Click "+ Upload job" in the top bar.',
  "Fill in the job name, the leak detection service you performed, the city, and the date the job was completed.",
  "Add a short description and, if the customer gave one, a testimonial.",
  TAG_SUGGESTIONS.length > 0
    ? `Tag the job so it's easy to search later (e.g. ${TAG_SUGGESTIONS.slice(0, 4).join(", ")}).`
    : "Tag the job so it's easy to search later — type a tag and press Enter.",
  "Drag in your photos and videos. When you submit, they upload into the Projects folder, in a sub-folder named after this job.",
  "Submit. You'll land on the project page and see a confirmation, then the job appears in the hub.",
];

function HowToUse() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("General");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitFn = useServerFn(submitFeedback);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      await submitFn({ data: { name, email, category, message } });
      toast.success("Thanks for your feedback!");
      setName("");
      setEmail("");
      setCategory("General");
      setMessage("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-heading text-3xl font-bold text-foreground">How to use</h1>
        <p className="mt-2 text-muted-foreground">
          A quick guide for {INDUSTRY.toLowerCase()} technicians logging a completed job.
        </p>

        <ol className="mt-8 space-y-4">
          {STEPS.map((step, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="pt-1 text-foreground">{step}</span>
            </li>
          ))}
        </ol>

        {/* Feedback form */}
        <div className="mt-16 rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-semibold text-foreground">Feedback</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Have a suggestion or found a bug? Let us know.
          </p>
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fb-name">Name</Label>
                <Input id="fb-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fb-email">Email</Label>
                <Input
                  id="fb-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="General">General</SelectItem>
                  <SelectItem value="Bug">Bug</SelectItem>
                  <SelectItem value="Suggestion">Suggestion</SelectItem>
                  <SelectItem value="Question">Question</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fb-message">Message</Label>
              <Textarea
                id="fb-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                required
              />
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send feedback"}
            </Button>
          </form>
        </div>
      </div>
    </PageShell>
  );
}
