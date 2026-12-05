/**
 * Two interlocking gold rings that draw themselves in, with a few soft
 * twinkles. Pure SVG + CSS (stroke-dashoffset / opacity), no images.
 */
/** `gid` must be unique per copy on a page: an SVG gradient inside a hidden copy paints nothing. */
export function RingsArt({ className = "", gid = "wed-gold" }: { className?: string; gid?: string }) {
  return (
    <svg viewBox="0 0 240 200" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4e6bf" />
          <stop offset="0.5" stopColor="#d6b46a" />
          <stop offset="1" stopColor="#a8823c" />
        </linearGradient>
      </defs>
      <circle className="wed-draw" pathLength={1} cx="95" cy="110" r="52" stroke={`url(#${gid})`} strokeWidth="5" />
      <circle className="wed-draw" pathLength={1} cx="148" cy="110" r="52" stroke={`url(#${gid})`} strokeWidth="5" style={{ animationDelay: "0.7s" }} />
      {/* Diamond */}
      <path className="wed-draw" pathLength={1} d="M80 58 L95 44 L110 58 L95 70 Z M80 58 H110" stroke={`url(#${gid})`} strokeWidth="2.5" strokeLinejoin="round" style={{ animationDelay: "1.3s" }} />
      {[
        [196, 46, 0],
        [36, 60, 900],
        [206, 168, 1700],
        [30, 160, 2400],
      ].map(([x, y, d]) => (
        <path
          key={`${x}${y}`}
          className="wed-twinkle"
          style={{ ["--d" as string]: `${d}ms` }}
          d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`}
          fill="#e9d39a"
        />
      ))}
    </svg>
  );
}

/** Small ring mark for chips and banners. */
export function RingsMark({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="9.5" cy="13.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="14.5" cy="13.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 6.5 9.5 5l1.5 1.5L9.5 8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
