import "server-only";
import { createServiceClient } from "./supabase";

/** Append-only record of every admin change and every sensitive event. */
export async function audit(
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  detail: Record<string, unknown> = {},
) {
  try {
    await createServiceClient()
      .from("audit_log")
      .insert({ actor_id: actorId, action, entity, entity_id: entityId, detail });
  } catch (err) {
    console.error("audit write failed:", (err as Error).message);
  }
}
