"use client";

import { useEffect, useState, useTransition } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "./push-actions";

type State = "checking" | "unsupported" | "needs-home-screen" | "off" | "on" | "blocked";

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * "Notify me on this phone": subscribes this device to admin push
 * notifications. On iPhone this only works inside the Home Screen app.
 */
export default function PushToggle() {
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<State>("checking");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) return setState(isIos() && !isStandalone() ? "needs-home-screen" : "unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  const turnOn = () =>
    start(async () => {
      setMsg("");
      try {
        if (!vapid) return setMsg("Notifications aren’t configured on the server yet (VAPID key missing).");
        const permission = await Notification.requestPermission();
        if (permission !== "granted") return setState(permission === "denied" ? "blocked" : "off");
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapid) }));
        const r = await savePushSubscription(sub.toJSON(), navigator.userAgent);
        if (!r.ok) return setMsg(r.error);
        setState("on");
        const t = await sendTestPush();
        setMsg(t.ok ? "Done — a test notification is on its way." : t.error);
      } catch (e) {
        setMsg(`Couldn’t turn on notifications: ${(e as Error).message}`);
      }
    });

  const turnOff = () =>
    start(async () => {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
      setMsg("");
    });

  const test = () =>
    start(async () => {
      const t = await sendTestPush();
      setMsg(t.ok ? `Sent to ${t.sent} device${t.sent === 1 ? "" : "s"}.` : t.error);
    });

  return (
    <section className="card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[17px] font-semibold">Phone notifications</h2>
          <p className="text-[13px] text-ink-2">New users, new ads, item types to approve, payments and contact messages.</p>
        </div>
        {state === "off" && (
          <button type="button" onClick={turnOn} disabled={pending} className="btn btn-primary btn-sm">
            {pending ? "Turning on…" : "Notify me on this phone"}
          </button>
        )}
        {state === "on" && (
          <div className="flex gap-2">
            <button type="button" onClick={test} disabled={pending} className="btn btn-quiet btn-sm">Send test</button>
            <button type="button" onClick={turnOff} disabled={pending} className="btn btn-quiet btn-sm">Turn off</button>
          </div>
        )}
      </div>

      {state === "on" && <p className="text-[13px] font-medium text-[#166534]">✓ On for this device.</p>}
      {state === "needs-home-screen" && (
        <ol className="list-decimal space-y-1 pl-5 text-[13px] text-ink-2">
          <li>In Safari, tap the Share button, then <strong>Add to Home Screen</strong>.</li>
          <li>Open renta.lk from the new Home Screen icon and sign in.</li>
          <li>Come back to Admin and tap <strong>Notify me on this phone</strong>.</li>
        </ol>
      )}
      {state === "blocked" && (
        <p className="text-[13px] text-ink-2">
          Notifications are blocked for renta.lk. On iPhone: Settings → Notifications → renta.lk → Allow Notifications, then reopen the app.
        </p>
      )}
      {state === "unsupported" && <p className="text-[13px] text-ink-2">This browser can’t receive notifications. Use the iPhone Home Screen app or Chrome.</p>}
      {msg && <p role="status" className="text-[13px] text-ink-2">{msg}</p>}
    </section>
  );
}
