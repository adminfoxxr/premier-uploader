// Server-side helpers for the sub-account media library (HighLevel Medias API,
// Version 2021-07-28). GHL_ACCESS_TOKEN and GHL_LOCATION_ID are read inside the
// handlers.
//
// Endpoints (base https://services.leadconnectorhq.com):
//   GET    /medias/files?altId&altType=location&type=folder|file&sortBy&sortOrder[&parentId][&query]
//   POST   /medias/folder        JSON { altId, altType, name, parentId? }
//   POST   /medias/upload-file   multipart { file, name, parentId }  -> { fileId, url }
//   DELETE /medias/{id}?altId&altType=location

import { ROOT_FOLDER } from "./app-config";

export type GhlMediaItem = {
  url: string;
  name: string;
  type: string;
  fileId?: string;
  cloudPath?: string;
  folderId?: string;
};

const API = "https://services.leadconnectorhq.com";
const VERSION = "2021-07-28";

function config() {
  const token = process.env["GHL_ACCESS_TOKEN"];
  const locationId = process.env["GHL_LOCATION_ID"];
  if (!token || !locationId) throw new Error("Media API not configured");
  return { token, locationId };
}

function headers(token: string, extra: Record<string, string> = {}) {
  return {
    Authorization: `Bearer ${token}`,
    Version: VERSION,
    Accept: "application/json",
    ...extra,
  };
}

async function apiError(res: Response, what: string): Promise<Error> {
  const text = await res.text().catch(() => "");
  let detail = text;
  try {
    const j = JSON.parse(text);
    detail = Array.isArray(j?.message) ? j.message.join(", ") : (j?.message ?? text);
  } catch {
    // not JSON
  }
  return new Error(`${what}: ${res.status}${detail ? ` ${String(detail).slice(0, 200)}` : ""}`);
}

type FolderRow = { _id?: string; id?: string; name?: string; parentId?: string | null };

// Find a folder by name under a parent ("" / undefined = root).
// Lists the parent's folders page by page rather than using the API's name
// search, which can lag behind newly created folders and cause duplicates.
//
// HighLevel keeps deleted folders in the trash and they still reserve their
// name, so creating "Smith job" again yields "Smith job (2)". An exact match
// wins; otherwise the oldest "name (n)" folder is used.
async function findFolder(name: string, parentId?: string): Promise<string | undefined> {
  const { token, locationId } = config();
  const pageSize = 100;
  const renamedPattern = new RegExp(`^${escapeRegExp(name)} \\(\\d+\\)$`);
  let renamed: FolderRow | undefined;
  for (let offset = 0; offset < 5000; offset += pageSize) {
    const params = new URLSearchParams({
      altId: locationId,
      altType: "location",
      type: "folder",
      sortBy: "createdAt",
      sortOrder: "asc",
      limit: String(pageSize),
      offset: String(offset),
    });
    if (parentId) params.set("parentId", parentId);
    const res = await fetch(`${API}/medias/files?${params}`, { headers: headers(token) });
    if (!res.ok) throw await apiError(res, `Failed to look up folder ${name}`);
    const page = ((await res.json()) as { files?: FolderRow[] }).files ?? [];
    // Root folders come back with parentId "" or null.
    const siblings = page.filter((f) => (parentId ? f.parentId === parentId : !f.parentId));
    const exact = siblings.find((f) => f.name === name);
    if (exact) return exact._id ?? exact.id;
    renamed ??= siblings.find((f) => renamedPattern.test(f.name ?? ""));
    if (page.length < pageSize) break;
  }
  return renamed?._id ?? renamed?.id;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function createFolder(name: string, parentId?: string): Promise<string> {
  const { token, locationId } = config();
  const body: Record<string, string> = { altId: locationId, altType: "location", name };
  if (parentId) body["parentId"] = parentId;
  const res = await fetch(`${API}/medias/folder`, {
    method: "POST",
    headers: headers(token, { "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await apiError(res, `Failed to create folder ${name}`);
  const json = (await res.json().catch(() => ({}))) as FolderRow;
  const id = json._id ?? json.id ?? (await findFolder(name, parentId));
  if (!id) throw new Error(`Created folder ${name} but couldn't read its id`);
  return id;
}

async function findOrCreateFolder(name: string, parentId?: string): Promise<string> {
  return (await findFolder(name, parentId)) ?? createFolder(name, parentId);
}

// Ensure Projects/<folderName> exists and return the sub-folder's id.
export async function ensureProjectFolder(folderName: string): Promise<string> {
  const rootId = await findOrCreateFolder(ROOT_FOLDER);
  return findOrCreateFolder(folderName, rootId);
}

// Upload a file into a folder. Returns the media item.
export async function uploadFileToFolder(
  folderId: string,
  file: { name: string; type: string; data: ArrayBuffer },
  folderName?: string,
): Promise<GhlMediaItem> {
  const { token } = config();
  const form = new FormData();
  form.append("file", new Blob([file.data], { type: file.type }), file.name);
  form.append("name", file.name);
  form.append("parentId", folderId);

  const res = await fetch(`${API}/medias/upload-file`, {
    method: "POST",
    headers: headers(token), // fetch sets the multipart Content-Type boundary
    body: form,
  });
  if (!res.ok) throw await apiError(res, "Upload failed");
  const json = (await res.json()) as { fileId?: string; url?: string };
  if (!json.url) throw new Error("Upload succeeded but no file URL was returned");
  return {
    url: json.url,
    name: file.name,
    type: file.type,
    ...(json.fileId ? { fileId: json.fileId } : {}),
    cloudPath: [ROOT_FOLDER, folderName, file.name].filter(Boolean).join("/"),
    folderId,
  };
}

// Delete a file from the media library by id.
export async function deleteMediaFile(fileId: string): Promise<void> {
  const { token, locationId } = config();
  const params = new URLSearchParams({ altId: locationId, altType: "location" });
  const res = await fetch(`${API}/medias/${encodeURIComponent(fileId)}?${params}`, {
    method: "DELETE",
    headers: headers(token),
  });
  if (!res.ok) throw await apiError(res, "Delete failed");
}
