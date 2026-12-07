import "server-only";
import { after } from "next/server";

/**
 * Push notifications to admins' phones (renta.lk added to the Home Screen,
 * "Notify me on this phone" tapped in Admin).
 *
 * notifyAdmins() never slows down or breaks the action that triggers it: the
 * sending is scheduled with after(), so it runs once the user already has
 * their response, and every error is swallowed and logged. Does nothing until
 * the VAPID keys are set (NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).
 */

export type { AdminNotice } from "./push-core";
export { sendToAdmins } from "./push-core";
import { sendToAdmins, type AdminNotice } from "./push-core";

/** Fire-and-forget: queued to run after the response is sent. */
export function notifyAdmins(n: AdminNotice) {
  try {
    after(() => sendToAdmins(n).catch((e) => console.error("push:", (e as Error).message)));
  } catch {
    // Outside a request (should not happen): send without waiting.
    void sendToAdmins(n).catch(() => {});
  }
}
