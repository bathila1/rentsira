const PATH = "M12 2.8l2.83 5.73 6.32.92-4.58 4.46 1.08 6.3L12 17.24l-5.65 2.97 1.08-6.3L2.85 9.45l6.32-.92z";

export function StarShape({ filled, size = 16 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATH} fill={filled ? "#f5a524" : "none"} stroke={filled ? "#f5a524" : "#c8cdd6"} strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  );
}

/** Read-only row of five stars (rounded to the nearest whole star). */
export default function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const full = Math.round(value);
  return (
    <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarShape key={n} filled={n <= full} size={size} />
      ))}
    </span>
  );
}
