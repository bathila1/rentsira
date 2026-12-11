"use server";

import { z } from "zod";
import { createServiceClient } from "@/lib/server/supabase";
import { clientIp, hashIp } from "@/lib/server/request";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { notifyAdmins } from "@/lib/server/notify";

/**
 * Contact form. Replaces the deleted "send-contact-email" edge function:
 * bot check + rate limit, the message is saved (so it is never lost), then
 * emailed to the team through Resend when RESEND_API_KEY is set. A failed
 * email does not fail the form — the message is in /admin/messages.
 */

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  phone: z.string().trim().max(20).optional(),
  topic: z.string().trim().min(2, "Please choose a topic").max(60),
  message: z.string().trim().min(5, "Please write a short message").max(500, "Please keep your message under 500 characters."),
});

type Result = { ok: true } | { ok: false; error: string };

/** Plain text: HTML tags and control characters removed. */
const cleanText = (s: string) =>
  s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendContactMessage(input: z.input<typeof schema>, turnstile?: string): Promise<Result> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const ip = await clientIp();
  const limit = await rateLimit(`contact:ip:${hashIp(ip)}`, 3, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };
  if (!(await verifyTurnstile(turnstile, ip))) return { ok: false, error: "Please complete the security check and try again." };

  const v = {
    name: cleanText(parsed.data.name),
    email: parsed.data.email,
    phone: parsed.data.phone || null,
    topic: cleanText(parsed.data.topic),
    message: cleanText(parsed.data.message),
  };

  const { error } = await createServiceClient().from("contact_messages").insert(v);
  if (error) {
    console.error("contact_messages insert failed:", error.message);
    return { ok: false, error: "Something went wrong. Please try again, or message us on WhatsApp." };
  }

  notifyAdmins({ title: `Contact message · ${v.topic}`, body: `${v.name}: ${v.message.slice(0, 120)}`, url: "/admin/messages" });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_EMAIL_TO || process.env.NEXT_PUBLIC_ADMIN_EMAIL;
  if (key && to) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "renta.lk <onboarding@resend.dev>",
          to: [to],
          reply_to: v.email,
          subject: `Contact form: ${v.topic} — ${v.name}`,
          html:
            `<p><strong>${esc(v.name)}</strong> &lt;${esc(v.email)}&gt;${v.phone ? ` · ${esc(v.phone)}` : ""}</p>` +
            `<p><strong>Topic:</strong> ${esc(v.topic)}</p>` +
            `<p style="white-space:pre-wrap">${esc(v.message)}</p>`,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) console.error("contact email failed:", res.status, await res.text());
    } catch (e) {
      console.error("contact email failed:", (e as Error).message);
    }
  }
  return { ok: true };
}
