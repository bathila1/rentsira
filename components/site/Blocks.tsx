import Link from "next/link";
import Icon from "./Icon";

/**
 * Banner placement. Until paid campaigns exist (sub-project 6) every slot shows
 * a house ad that sells the space itself. The box keeps a fixed height either
 * way, so a campaign going live never shifts the layout.
 */
export function AdSlot({ placement, tone = "default" }: { placement: string; tone?: "default" | "wedding" }) {
  return (
    <aside aria-label="Sponsored" data-ad-slot={placement} className="flex flex-col gap-2">
      <span className="text-[11px] font-semibold tracking-[0.08em] text-ink-2 uppercase">Sponsored</span>
      <Link
        href="/contact?topic=advertising"
        className={`flex h-28 flex-col items-center justify-center gap-1 rounded-[22px] border border-dashed px-6 text-center transition hover:border-accent ${
          tone === "wedding" ? "border-[#d8ccb4] bg-ivory" : "border-line-strong bg-surface"
        }`}
      >
        <span className="text-[16px] font-semibold text-ink">
          {tone === "wedding" ? "Photographers, florists, venues — reach couples here" : "Your brand here"}
        </span>
        <span className="text-[13px] text-ink-2">Banner space on renta.lk · Get in touch</span>
      </Link>
    </aside>
  );
}

export function Breadcrumbs({ trail }: { trail: { name: string; path: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[13px] text-ink-2">
      <ol className="flex flex-wrap items-center gap-1">
        {trail.map((c, i) => (
          <li key={c.path} className="flex items-center gap-1">
            {i > 0 && <Icon name="chevronRight" size={12} stroke={2} className="opacity-50" />}
            {i === trail.length - 1 ? (
              <span aria-current="page" className="text-ink">{c.name}</span>
            ) : (
              <Link href={c.path} className="transition hover:text-ink">{c.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="card divide-y divide-line overflow-hidden">
      {items.map((f) => (
        <details key={f.q} className="group px-5 py-4 sm:px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {f.q}
            <Icon name="chevronDown" size={16} stroke={2.2} className="shrink-0 text-ink-2 transition group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  actions,
}: {
  title: string;
  body: string;
  /** Replaces the default vehicle buttons. */
  actions?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-5 py-7 text-center sm:py-10">
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{title}</h2>
        <p className="text-[14px] leading-relaxed text-ink-2">{body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {actions ?? (
          <>
            <Link href="/request" className="btn btn-primary">Request a vehicle</Link>
            <Link href="/get-started" className="btn btn-quiet">List yours free</Link>
          </>
        )}
      </div>
    </div>
  );
}

export function SectionHeader({
  title,
  href,
  linkLabel = "See all",
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="title-2">{title}</h2>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-0.5 text-[15px] font-medium text-accent-ink hover:underline">
          {linkLabel}
          <Icon name="chevronRight" size={14} stroke={2.2} />
        </Link>
      )}
    </div>
  );
}
