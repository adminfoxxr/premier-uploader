import { getRequest } from "@tanstack/react-start/server";

// Public origin of the app (e.g. "https://archive.example.com"), for links in emails.
//
// Server functions have no `window`, so this used to fall back to "" whenever
// VITE_APP_URL was unset, which sent Supabase a relative redirectTo
// ("/accept-invite?token=…"). Supabase rejects that and redirects to the
// project's Site URL instead, so the invite token was lost and the invite
// could never be accepted.
//
// Order: VITE_APP_URL if set, otherwise the origin of the current request
// (respecting proxy headers).
export function appOrigin(): string {
  const configured = process.env["VITE_APP_URL"]?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const request = getRequest();
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || url.host;
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}
