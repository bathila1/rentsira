"use client";

import Icon from "./Icon";

/** The progress bar shared by every step of posting an ad. */
export const POST_STEPS = ["What", "Details", "Where"] as const;

/**
 * ‹  ▬▬▬ ▬▬▬ ▬▬▬  ›
 *    1. What · 2. Details · 3. Where
 *
 * Back and Next arrows sit either side of the progress bar so moving between
 * steps never needs a scroll to the bottom.
 */
export default function FormSteps({
  step,
  onGoTo,
  onBack,
  onNext,
}: {
  /** 0-based current step. */
  step: number;
  /** Lets people jump back to an earlier step. */
  onGoTo?: (i: number) => void;
  /** Left arrow (previous step, or leave the form on step 1). */
  onBack?: () => void;
  /** Right arrow (validate + next step). Omit on the last step. */
  onNext?: () => void;
}) {
  const arrow =
    "flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-line-strong transition hover:ring-accent active:scale-95 disabled:opacity-30";

  return (
    <div className="flex items-center gap-3">
      {onBack && (
        <button type="button" onClick={onBack} aria-label={step > 0 ? "Previous step" : "Back"} className={arrow}>
          <Icon name="chevronLeft" size={18} stroke={2.4} />
        </button>
      )}
      <ol className="grid flex-1 grid-cols-3 gap-2" aria-label={`Step ${step + 1} of ${POST_STEPS.length}`}>
        {POST_STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              disabled={!onGoTo || i >= step}
              onClick={() => onGoTo?.(i)}
              aria-current={i === step ? "step" : undefined}
              className="flex w-full flex-col gap-1.5 text-left disabled:cursor-default"
            >
              <span className={`h-1.5 rounded-full transition ${i <= step ? "bg-accent" : "bg-sunken"}`} />
              <span className={`text-[12px] font-semibold sm:text-[13px] ${i === step ? "text-ink" : "text-ink-2"}`}>
                {i + 1}. {label}
              </span>
            </button>
          </li>
        ))}
      </ol>
      {onBack && (
        <button type="button" onClick={onNext} disabled={!onNext} aria-label="Next step" className={arrow}>
          <Icon name="chevronRight" size={18} stroke={2.4} />
        </button>
      )}
    </div>
  );
}
