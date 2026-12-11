/**
 * Line icons drawn on a 24px grid with a 1.75 stroke, so every icon on the
 * site has the same weight. Decorative by default; pass `label` when the icon
 * carries meaning on its own.
 */

const PATHS: Record<string, string> = {
  car: "M3 16v-3l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v3M3 16h18M3 16v2h3v-2M18 16v2h3v-2M7 12.5h.01M17 12.5h.01",
  van: "M2 17V7a1 1 0 0 1 1-1h12l5 5v6M2 17h20M6 17v1.5M18 17v1.5M15 6v5h5M5 10h6",
  wedding: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  bus: "M5 18V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12M5 18h14M5 12h14M8 18v2M16 18v2M8.5 15h.01M15.5 15h.01",
  bike: "M2.5 17.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15.5 17.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5.5 17.5L9 10h5l4.5 7.5M12 10l-2-3H8",
  tuk: "M3 16V9a3 3 0 0 1 3-3h7l4 5h2a2 2 0 0 1 2 2v3M3 16h18M13 6v5h4M6.5 16a1.5 1.5 0 1 0 3 0M15.5 16a1.5 1.5 0 1 0 3 0",
  lorry: "M2 17V6h12v11M14 9h4l4 4v4M2 17h20M6 17a2 2 0 1 0 4 0M16 17a2 2 0 1 0 4 0",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  search: "M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14zM20 20l-3.5-3.5",
  home: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  plus: "M12 5v14M5 12h14",
  user: "M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM4 21c0-4 3.6-7 8-7s8 3 8 7",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5z",
  calendar: "M5 5h14a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5zM3.5 10h17M8 3v4M16 3v4",
  chevronRight: "M9 6l6 6-6 6",
  chevronLeft: "M15 6l-6 6 6 6",
  chevronDown: "M6 9l6 6 6-6",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  phone: "M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  chat: "M4 20l1.3-3.9A8 8 0 1 1 8 19.2z",
  seat: "M7 4v9h10M7 13l-2 7M17 13l2 7M7 9h7",
  fuel: "M4 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M3 20h12M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3M7 8h4",
  steering: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 14a2 2 0 1 0 0-4a2 2 0 0 0 0 4zM3.5 10.5l6.5 1.5M20.5 10.5L14 12M12 14v7",
  check: "M5 12.5l4.5 4.5L19 7",
  shield: "M12 3l7 3v6c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6z M9 12l2 2 4-4",
  share: "M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  info: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 11v5M12 8h.01",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  filter: "M4 7h10M18 7h2M4 17h4M12 17h8M16 9a2 2 0 1 0 0-4a2 2 0 0 0 0 4zM10 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4z",
  close: "M6 6l12 12M18 6L6 18",
  map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  key: "M14 10a4 4 0 1 0-1.2 2.8L20 20M17 17l2-2",
  // Rental sections
  tent: "M2.5 20L12 4l9.5 16zM12 4v16M8.5 20L12 13.5 15.5 20M1.5 20h21",
  flame: "M12 21c-3.9 0-7-2.6-7-6.4 0-2.9 1.9-4.9 3.4-6.3.3 1.9 1.4 2.9 2.4 3.4C10.9 8 12.2 5.1 15 3c0 3.1 4 5.4 4 11.6 0 3.8-3.1 6.4-7 6.4z",
  speaker: "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 18a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7zM12 7.5h.01",
  party: "M12 14.5c3 0 5.5-2.9 5.5-6.3S15 2.5 12 2.5 6.5 4.8 6.5 8.2s2.5 6.3 5.5 6.3zM11 16.5l1-2 1 2zM12 16.5c0 2.5-2.5 2.5-2.5 5",
  camera: "M4 7.5h3l1.8-3h6.4l1.8 3h3a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1zM12 17a3.75 3.75 0 1 0 0-7.5a3.75 3.75 0 0 0 0 7.5z",
  tool: "M14.7 6.3a4 4 0 0 0 5 5L21 12.6 12.6 21 3 11.4 11.4 3l1.3 1.3a4 4 0 0 0 2 2zM7.5 13.5l3 3",
  tv: "M3.5 5.5h17a1 1 0 0 1 1 1V17a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1zM8 21h8M12 18v3",
  ball: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 3v4.5M15.8 10.3l4.6-1.5M14.3 14.7l2.8 4M9.7 14.7l-2.8 4M8.2 10.3L3.6 8.8",
  stroller: "M4.5 4a8 8 0 0 0 8 8V4zM3 12h14l2.5-6H22M6 21a2 2 0 1 0 0-4a2 2 0 0 0 0 4zM16 21a2 2 0 1 0 0-4a2 2 0 0 0 0 4zM6 17l2-5M16 17l-2-5",
  near: "M3 11l18-8-8 18-2-8z",
  back: "M15 5l-7 7 7 7",
  shirt: "M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z",
  music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0z",
  wallet: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 9h16M15.5 14h2",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  more: "M12 5.5h.01M12 12h.01M12 18.5h.01",
  edit: "M4 20h4l10.5-10.5a2.83 2.83 0 0 0-4-4L4 16v4zM13.5 6.5l4 4",
  trash: "M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
  pause: "M8 5v14M16 5v14",
  play: "M7 4.5v15l12-7.5z",
  volume: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
  volumeOff: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5",
  store: "M4 9.5V20h16V9.5M3 4h18l-1.5 5.5a2.6 2.6 0 0 1-5 0a2.6 2.6 0 0 1-5 0a2.6 2.6 0 0 1-5 0zM9.5 20v-5h5v5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  copy: "M9 9h10v11H9zM5 15V4h10",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z",
  truck: "M2 17V6h12v11M14 9h4l4 4v4M2 17h20M6 17a2 2 0 1 0 4 0M16 17a2 2 0 1 0 4 0",
  crown: "M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5zM5 19h14",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  star: "M12 2.8l2.83 5.73 6.32.92-4.58 4.46 1.08 6.3L12 17.24l-5.65 2.97 1.08-6.3L2.85 9.45l6.32-.92z",
};

export default function Icon({
  name,
  size = 22,
  stroke = 1.75,
  className,
  label,
}: {
  name: keyof typeof PATHS | string;
  size?: number;
  stroke?: number;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={PATHS[name] ?? PATHS.grid} />
    </svg>
  );
}

/** WhatsApp's mark, filled — the brand shape people look for on the button. */
export function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35z" />
      <path d="M12 0C5.37 0 0 5.37 0 12c0 2.12.55 4.11 1.51 5.84L.06 23.57a.75.75 0 0 0 .92.92l5.73-1.45A11.94 11.94 0 0 0 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0zm0 21.75c-1.8 0-3.5-.49-4.95-1.36l-.36-.21-3.68.93.95-3.68-.23-.37A9.71 9.71 0 0 1 2.25 12C2.25 6.62 6.62 2.25 12 2.25S21.75 6.62 21.75 12 17.38 21.75 12 21.75z" />
    </svg>
  );
}
