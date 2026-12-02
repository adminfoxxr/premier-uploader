import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ADMIN_EMAIL } from "./app-config";
import { verifyPasscode } from "./admin-auth.server";

// Verify the super-admin passcode. Returns the admin email on success.
// ADMIN_PASSCODE is read inside the handler (call-time injection).
export const verifyAdminPasscode = createServerFn({ method: "POST" })
  .validator((data) =>
    z.object({ passcode: z.string().min(1) }).parse(data),
  )
  .handler(async ({ data }) => {
    const expected = process.env["ADMIN_PASSCODE"];
    if (!expected) {
      throw new Error("Admin passcode is not configured.");
    }
    if (!verifyPasscode(data.passcode, expected)) {
      throw new Error("Invalid passcode.");
    }
    return { email: ADMIN_EMAIL };
  });
