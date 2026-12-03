import Link from "next/link";
import Icon from "./Icon";

/**
 * ‹ 1 2 3 … 9 ›  — numbered pages, each a real link (crawlable, shareable).
 * Every page is loaded from the database on its own (24 ads at a time).
 */
export default function Pagination({
  page,
  pages,
  href,
}: {
  page: number;
  pages: number;
  /** URL for page n (1-based). */
  href: (n: number) => string;
}) {
  if (pages <= 1) return null;

  // First, last, and the page either side of the current one: always fits
  // one row on a phone.
  const shown = [...new Set([1, pages, page - 1, page, page + 1])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);

  const cell = "flex h-10 min-w-10 items-center justify-center rounded-full px-2.5 text-[15px] font-semibold transition sm:h-11 sm:min-w-11";

  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-1 sm:gap-1.5">
      {page > 1 ? (
        <Link href={href(page - 1)} aria-label="Previous page" className={`${cell} bg-surface ring-1 ring-line hover:ring-line-strong`}>
          <Icon name="chevronLeft" size={16} stroke={2.4} />
        </Link>
      ) : (
        <span aria-hidden="true" className={`${cell} text-ink-2/40`}>
          <Icon name="chevronLeft" size={16} stroke={2.4} />
        </span>
      )}
      {shown.map((n, i) => (
        <span key={n} className="flex items-center gap-1 sm:gap-1.5">
          {i > 0 && n - shown[i - 1] > 1 && <span className="px-0.5 text-ink-2">…</span>}
          {n === page ? (
            <span aria-current="page" className={`${cell} bg-accent text-white`}>{n}</span>
          ) : (
            <Link href={href(n)} className={`${cell} bg-surface ring-1 ring-line hover:ring-line-strong`}>{n}</Link>
          )}
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} aria-label="Next page" className={`${cell} bg-surface ring-1 ring-line hover:ring-line-strong`}>
          <Icon name="chevronRight" size={16} stroke={2.4} />
        </Link>
      ) : (
        <span aria-hidden="true" className={`${cell} text-ink-2/40`}>
          <Icon name="chevronRight" size={16} stroke={2.4} />
        </span>
      )}
    </nav>
  );
}
