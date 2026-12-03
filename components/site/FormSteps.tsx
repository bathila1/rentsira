"use client";

/** The progress bar shared by every step of posting an ad. */
export const POST_STEPS = ["What", "Details", "Where"] as const;

export default function FormSteps({
  step,
  onGoTo,
}: {
  /** 0-based current step. */
  step: number;
  /** Lets people jump back to an earlier step. */
  onGoTo?: (i: number) => void;
}) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label={`Step ${step + 1} of ${POST_STEPS.length}`}>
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
            <span className={`text-[13px] font-semibold ${i === step ? "text-ink" : "text-ink-2"}`}>
              {i + 1}. {label}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
