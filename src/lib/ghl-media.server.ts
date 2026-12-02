// Server-side helpers for the sub-account media library API.
// GHL_ACCESS_TOKEN and GHL_LOCATION_ID are read inside the handlers.

export type GhlMediaItem = {
  url: string;
  name: string;
  type: string;
  fileId?: string;
  cloudPath?: string;
};

// Ensure a folder exists under the root "Projects" folder and return its id.
// The media API uses /medias/folders endpoints.
export async function ensureProjectFolder(folderName: string): Promise<string> {
  const token = process.env["GHL_ACCESS_TOKEN"];
  const locationId = process.env["GHL_LOCATION_ID"];
  if (!token || !locationId) throw new Error("Media API not configured");

  const base = `https://services.leadconnectorhq.com/v2/locations/${locationId}/medias/folders`;

  // List existing folders to find the root "Projects" folder.
  const rootId = await findOrCreateFolder(base, token, "Projects", "");
  // Find or create the project sub-folder under root.
  return findOrCreateFolder(base, token, folderName, rootId);
}

async function findOrCreateFolder(
  base: string,
  token: string,
  name: string,
  parentId: string,
): Promise<string> {
  const listUrl = parentId
    ? `${base}?parentId=${encodeURIComponent(parentId)}&limit=100`
    : `${base}?limit=100`;
  const res = await fetch(listUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
      Version: "2021-07-28",
      Accept: "application/json",
    },
  });
  if (res.ok) {
    const json = await res.json();
    // The response key varies; check common shapes.
    const folders: any[] =
      json?.folders ?? json?.items ?? json?.data ?? json ?? [];
    const arr = Array.isArray(folders) ? folders : [];
    const found = arr.find(
      (f) => (f.name ?? f.title) === name,
    );
    if (found) return found.id ?? found._id ?? found.folderId;
  }

  // Create the folder.
  const body: Record<string, unknown> = { name };
  if (parentId) body["parentId"] = parentId;
  const res2 = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Version: "2021-07-28",
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res2.ok) {
    const text = await res2.text();
    throw new Error(`Failed to create folder ${name}: ${res2.status} ${text}`);
  }
  const json2 = await res2.json();
  return json2.id ?? json2._id ?? json2.folderId;
}

// Upload a file to a folder. Returns the media item.
export async function uploadFileToFolder(
  folderId: string,
  file: { name: string; type: string; data: ArrayBuffer },
): Promise<GhlMediaItem> {
  const token = process.env["GHL_ACCESS_TOKEN"];
  const locationId = process.env["GHL_LOCATION_ID"];
  if (!token || !locationId) throw new Error("Media API not configured");

  const url = `https://services.leadconnectorhq.com/v2/locations/${locationId}/medias/uploadFile`;
  const form = new FormData();
  form.append("file", new Blob([file.data], { type: file.type }), file.name);
  form.append("folderId", folderId);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Version: "2021-07-28",
      Accept: "application/json",
    },
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed: ${res.status} ${text}`);
  }
  const json = await res.json();
  // Response shape varies; extract the url and id.
  const fileUrl =
    json?.uploadedFile?.url ??
    json?.url ??
    json?.file?.url ??
    json?.uploadedFile?.preview ??
    "";
  const fileId =
    json?.uploadedFile?.id ??
    json?.id ??
    json?.file?.id ??
    json?.fileId ??
    "";
  return {
    url: fileUrl,
    name: file.name,
    type: file.type,
    fileId,
    cloudPath: `Projects/${file.name}`,
  };
}

// Delete a file from the media library by id.
export async function deleteMediaFile(fileId: string): Promise<void> {
  const token = process.env["GHL_ACCESS_TOKEN"];
  const locationId = process.env["GHL_LOCATION_ID"];
  if (!token || !locationId) throw new Error("Media API not configured");
  const url = `https://services.leadconnectorhq.com/v2/locations/${locationId}/medias/files/${encodeURIComponent(fileId)}`;
  const res = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      Version: "2021-07-28",
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Delete failed: ${res.status} ${text}`);
  }
}
