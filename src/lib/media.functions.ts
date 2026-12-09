import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { MediaItem } from "./types";

// Upload a file to the sub-account media library under Projects/<jobTitle>.
// Requires an authenticated session (technician or admin).
// The client passes the file as a base64 data URL + metadata.
export const uploadMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) =>
    z
      .object({
        fileName: z.string().min(1).max(255),
        fileType: z.string().max(200),
        folder: z.string().min(1).max(255),
        // Folder id returned by an earlier upload in the same batch; skips the lookup.
        folderId: z
          .string()
          .regex(/^[a-zA-Z0-9]{8,64}$/)
          .optional(),
        dataUrl: z.string().min(1),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { ensureProjectFolder, uploadFileToFolder } = await import("@/lib/ghl-media.server");
    const folderId = data.folderId ?? (await ensureProjectFolder(data.folder));
    // Decode base64 data URL to ArrayBuffer.
    const base64 = data.dataUrl.split(",")[1] ?? "";
    const buf = Buffer.from(base64, "base64");
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const item = await uploadFileToFolder(
      folderId,
      { name: data.fileName, type: data.fileType, data: ab },
      data.folder,
    );
    return { item: item as MediaItem, folderId };
  });

// Delete a media file from the sub-account media library.
export const deleteMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ fileId: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const { deleteMediaFile } = await import("@/lib/ghl-media.server");
    await deleteMediaFile(data.fileId);
    return { ok: true };
  });
