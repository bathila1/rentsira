/**
 * Sri Lanka flag, simplified so it stays crisp at headline size (the 🇱🇰
 * emoji shows as "LK" on Windows). Proportions 1:2 like the real flag.
 */
export default function SriLankaFlag({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 40" className={className} role="img" aria-label="Sri Lanka flag">
      <rect width="80" height="40" rx="4" fill="#FFBE29" />
      <rect x="3" y="3" width="9" height="34" fill="#005F56" />
      <rect x="12" y="3" width="9" height="34" fill="#FF7814" />
      <rect x="24" y="3" width="53" height="34" fill="#8D2029" />
      {/* Lion holding a sword, reduced to a clean silhouette */}
      <path
        fill="#FFBE29"
        d="M40 29c0-3 1.5-5 4-6l-1-5c0-3 2-5 5-5 2 0 3.5 1 4.3 2.6l3.7-.6-2.4 2.8c.3 1.2.2 2.4-.4 3.6 2.6 1 4.8 3.2 4.8 6.6h-3.4l-.8-2.6-2.2 2.6h-3.6l1.6-2.4-3.2.4-1.4 2H40z"
      />
      <path fill="#FFBE29" d="M57 11.5l1.2-1.2 2 2-1.2 1.2zM58.4 13.4l-1.6 4.2-1-.4 1.6-4.2z" />
      {/* Bo leaves in the corners */}
      <path fill="#FFBE29" d="M27 6.5c1.6 0 2.6 1 2.6 2.4-1.6 0-2.6-1-2.6-2.4zM74 6.5c-1.6 0-2.6 1-2.6 2.4 1.6 0 2.6-1 2.6-2.4zM27 33.5c1.6 0 2.6-1 2.6-2.4-1.6 0-2.6 1-2.6 2.4zM74 33.5c-1.6 0-2.6-1-2.6-2.4 1.6 0 2.6 1 2.6 2.4z" />
    </svg>
  );
}
