import { requireUser } from "@/lib/server/auth";
import ProfileForm from "./ProfileForm";
import { signOut } from "../actions";
import { isPhoneEmail, prettyPhone } from "@/lib/phone-account";

export default async function ProfilePage() {
  const { user, profile } = await requireUser();
  const phoneAccount = isPhoneEmail(user.email);
  const signedInAs = phoneAccount ? prettyPhone(profile?.phone ?? "") : user.email;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h2 className="title-2">Profile</h2>
      <ProfileForm
        email={phoneAccount ? "" : (user.email ?? "")}
        phoneLocked={phoneAccount}
        verified={!!profile?.phone_verified}
        initial={{
          full_name: profile?.full_name ?? "",
          phone: profile?.phone ?? "",
          phoneWhatsapp: profile?.phoneWhatsapp ?? "",
        }}
      />
      <form action={signOut} className="card flex items-center justify-between gap-4 p-5">
        <div className="flex flex-col">
          <span className="text-[16px] font-semibold">Sign out</span>
          <span className="text-[13px] text-ink-2">Signed in as {signedInAs}</span>
        </div>
        <button type="submit" className="btn btn-quiet btn-sm">Sign out</button>
      </form>
    </div>
  );
}
