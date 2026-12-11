import Icon from "./Icon";

/**
 * "At a glance" facts + numbered "How to rent" steps. Short lists instead of
 * paragraphs: quick to scan on a phone, and Google can lift them straight
 * into results. Only pass real facts from data the page already shows.
 */
export default function Glance({
  facts,
  steps,
  titleClass = "title-2",
}: {
  facts: string[];
  steps: string[];
  titleClass?: string;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className={titleClass}>At a glance</h2>
        <ul className="mt-4 flex flex-col gap-2.5">
          {facts.map((f) => (
            <li key={f} className="flex items-start gap-3 text-[16px] leading-snug text-ink">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
                <Icon name="check" size={13} stroke={2.6} />
              </span>
              {f}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className={titleClass}>How to rent</h2>
        <ol className="mt-4 flex flex-col gap-2.5">
          {steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3 text-[16px] leading-snug text-ink">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-surface">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
