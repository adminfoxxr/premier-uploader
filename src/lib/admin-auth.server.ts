// Server-side helpers for admin passcode verification and admin auth.
// crypto.timingSafeEqual is used LAZILY inside the handler (never at module
// scope) so it isn't externalized for the browser.

import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyPasscode(input: string, expected: string): boolean {
  if (!input || !expected) return false;
  if (input.length !== expected.length) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return timingSafeEqual(a, b);
}

// Constant-time string compare helper for tokens.
export function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ah = createHmac("sha256", "x").update(a).digest();
  const bh = createHmac("sha256", "x").update(b).digest();
  return timingSafeEqual(ah, bh);
}
