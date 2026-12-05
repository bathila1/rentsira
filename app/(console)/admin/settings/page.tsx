import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { coerceSettings } from "@/utils/site-settings";
import { SettingsForm } from "../controls";
import WelcomeVideoForm from "./WelcomeVideoForm";

export default async function AdminSettings() {
  await requireAdmin();
  const db = createServiceClient();
  const [{ data }, welcome] = await Promise.all([
    db.from("site_settings").select("payments_enabled, payhere_mode, free_bump_enabled").eq("id", 1).maybeSingle(),
    // Separate read: these columns only exist after the 20261210 migration.
    db.from("site_settings").select("welcome_video_enabled, welcome_video_url").eq("id", 1).maybeSingle(),
  ]);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="title-1">Settings</h1>
      <SettingsForm
        initial={coerceSettings(data)}
        payhereConfigured={!!process.env.PAYHERE_MERCHANT_ID && !!process.env.PAYHERE_MERCHANT_SECRET}
      />
      <WelcomeVideoForm
        ready={!welcome.error}
        initial={{ enabled: !!welcome.data?.welcome_video_enabled, url: welcome.data?.welcome_video_url ?? "" }}
      />
    </div>
  );
}
