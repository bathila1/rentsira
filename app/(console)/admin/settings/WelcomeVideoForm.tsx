"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/site/Icon";
import { Spinner } from "@/components/site/forms";
import { createClient } from "@/utils/supabase/client";
import { updateWelcomeVideo, welcomeUploadUrl } from "../actions";

/** Settings card: the guide video first-time visitors see, with an on/off switch. */
export default function WelcomeVideoForm({ initial, ready }: { initial: { enabled: boolean; url: string }; ready: boolean }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [url, setUrl] = useState(initial.url);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  const save = (next: { enabled: boolean; url: string }) =>
    start(async () => {
      const r = await updateWelcomeVideo(next);
      setMsg({ ok: r.ok, text: r.ok ? (next.enabled ? "Saved — new visitors will see the video." : "Saved — the video is off.") : r.error });
      if (r.ok) router.refresh();
    });

  async function upload(f: File | undefined) {
    if (!f) return;
    setMsg(null);
    setUploading(true);
    try {
      const signed = await welcomeUploadUrl(f.type, f.size);
      if (!signed.ok) return setMsg({ ok: false, text: signed.error });
      const { error } = await createClient().storage.from("site-media").uploadToSignedUrl(signed.path, signed.token, f, { contentType: f.type, cacheControl: "31536000" });
      if (error) return setMsg({ ok: false, text: "Upload failed. Check your connection and try again." });
      setUrl(signed.url);
      setMsg({ ok: true, text: "Uploaded. Switch it on and save." });
    } finally {
      setUploading(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <span className="flex flex-col">
          <span className="text-[15px] font-semibold">Welcome video</span>
          <span className="text-[13px] text-ink-2">Plays once for first-time visitors, muted with “Tap for sound”, and closes when it ends.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-label="Show the welcome video"
          checked={enabled}
          disabled={!ready || pending}
          onChange={(e) => {
            setEnabled(e.target.checked);
            save({ enabled: e.target.checked, url });
          }}
          className="mt-1 size-5 shrink-0 accent-[var(--accent)]"
        />
      </div>

      {!ready && <p className="rounded-2xl bg-accent-soft px-4 py-3 text-[14px] text-accent-ink">Run the 20261210 migration in Supabase to use this.</p>}
      {msg && <p role="status" className={`rounded-2xl px-4 py-3 text-[14px] ${msg.ok ? "bg-sunken" : "bg-accent-soft text-accent-ink"}`}>{msg.text}</p>}

      {url ? (
        <video src={url} controls muted playsInline preload="metadata" className="max-h-72 w-full rounded-2xl bg-black" />
      ) : (
        <div className="flex h-32 items-center justify-center rounded-2xl border-2 border-dashed border-line-strong text-[14px] text-ink-2">No video yet</div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!ready || uploading} onClick={() => file.current?.click()} className="btn btn-quiet btn-sm">
          {uploading ? <Spinner /> : <Icon name="plus" size={16} stroke={2.2} />} {url ? "Replace video" : "Upload video"}
        </button>
        {url && (
          <a href="/?welcome=preview" target="_blank" rel="noopener" className="btn btn-quiet btn-sm">
            <Icon name="play" size={14} /> Preview on the site
          </a>
        )}
        {url && (
          <button type="button" disabled={pending} onClick={() => { setUrl(""); setEnabled(false); save({ enabled: false, url: "" }); }} className="btn btn-quiet btn-sm text-accent-ink">
            Remove
          </button>
        )}
        <button type="button" disabled={!ready || pending || uploading} onClick={() => save({ enabled, url })} className="btn btn-primary btn-sm ml-auto">
          {pending && <Spinner />} Save
        </button>
      </div>
      <input ref={file} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => upload(e.target.files?.[0])} />
      <p className="text-[12.5px] text-ink-2">MP4 or WebM, under 50 MB. A short vertical video (9:16, under 60 seconds, 720p) loads fastest on phones.</p>
    </section>
  );
}
