// Shared types for the Project Archive app.

export type MediaItem = {
  url: string;
  name: string;
  type: string;
  fileId?: string;
  cloudPath?: string;
  /** Media-library folder the file was uploaded into. */
  folderId?: string;
};

export type Job = {
  id: string;
  title: string;
  description: string | null;
  city: string | null;
  project_date: string | null;
  testimonial: string | null;
  service: string | null;
  tags: string[] | null;
  media: MediaItem[] | null;
  created_by: string | null;
  /** Only filled in for signed-in views (dashboard, admin). */
  created_by_email?: string | null;
  assigned_to: string[] | null;
  created_at: string;
  updated_at: string;
};

export type Feedback = {
  id: string;
  name: string | null;
  email: string | null;
  category: string | null;
  message: string | null;
  created_at: string;
};

export type Invitation = {
  id: string;
  email: string;
  token: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  invited_by: string | null;
  expires_at: string;
  created_at: string;
  accepted_at: string | null;
};

export type Changelog = {
  id: string;
  title: string;
  description: string | null;
  version: string | null;
  created_at: string;
};

export type ErrorLog = {
  id: string;
  message: string | null;
  stack: string | null;
  route: string | null;
  severity: string | null;
  created_at: string;
};

export type AppSettings = Record<string, string>;

export type SortKey = "created" | "date" | "name";
export type SortDir = "asc" | "desc";
export type ViewMode = "grid" | "list";
