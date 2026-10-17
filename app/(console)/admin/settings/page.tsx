import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { coerceSettings } from "@/utils/site-settings";
import { SettingsForm } from "../controls";

export default async function AdminSettings() {
  await requireAdmin();
  const { data } = await createServiceClient()
    .from("site_settings")
    .select("payments_enabled, payhere_mode, free_bump_enabled")
    .eq("id", 1)
    .maybeSingle();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="title-1">Settings</h1>
      <SettingsForm
        initial={coerceSettings(data)}
        payhereConfigured={!!process.env.PAYHERE_MERCHANT_ID && !!process.env.PAYHERE_MERCHANT_SECRET}
      />
    </div>
  );
}
