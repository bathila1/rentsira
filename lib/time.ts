/**
 * Sri Lanka time. Servers (Vercel, Supabase) run on UTC, so every date shown
 * or compared on the site must name the time zone explicitly — otherwise
 * times show 5½ hours behind and "today" is still yesterday until 5:30 am.
 */
export const LK_TZ = "Asia/Colombo";

/** Today's date in Sri Lanka as YYYY-MM-DD (for date inputs and checks). */
export function todayLK(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LK_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
