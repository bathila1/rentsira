"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { Alert, Spinner, useTurnstile } from "@/components/site/forms";
import { PhoneSignIn } from "@/components/site/AuthForms";
import Icon from "@/components/site/Icon";
import Stars, { StarShape } from "./Stars";
import { COMMENT_MAX, REPORT_REASONS, summarize } from "@/lib/review-rules";
import { deleteMyReview, myReviewState, postReview, reportReview, type ReviewState } from "@/app/(site)/reviews/actions";
import type { PublicReview } from "@/lib/reviews";

type Kind = "vehicle" | "item";
const SHOWN = 3;
const LABELS = ["Terrible", "Bad", "Okay", "Good", "Excellent"];
// Bottom sheet on phones, centred card on wider screens. Native <dialog>: focus trap + Esc for free.
const SHEET =
  "m-0 mt-auto max-h-[90dvh] outline-none w-full max-w-none overflow-y-auto rounded-t-[28px] bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-ink shadow-[var(--shadow-float)] backdrop:bg-black/45 sm:m-auto sm:max-w-md sm:rounded-[28px] sm:p-6";
// Supabase keeps the session in a JS-readable "sb-<ref>-auth-token" cookie. No
// cookie means signed out for sure, so the sheet can show sign-in with no round trip.
const hasSession = () => /(?:^|;\s*)sb-[^=]+-auth-token(?:\.0)?=/.test(document.cookie);
const SIGNED_OUT: ReviewState = { signedIn: false };
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Colombo" });

/**
 * Ratings & reviews on an ad page. Low on the page by design. The sheet (and
 * its Turnstile check) only loads when someone taps "Rate this".
 */
export default function Reviews({ kind, id, title, initial }: { kind: Kind; id: string; title: string; initial: PublicReview[] }) {
  const [reviews, setReviews] = useState(initial);
  const [all, setAll] = useState(false);
  const [notice, setNotice] = useState("");
  const [rateOpen, setRateOpen] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);
  const rateRef = useRef<HTMLDialogElement>(null);
  const reportRef = useRef<HTMLDialogElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  // The visitor's own review (only they get Edit / Delete on it).
  const [mineId, setMineId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // "Who am I here?" — started on touch/hover of the button and kept, so the sheet opens ready.
  const mine = useRef<Promise<ReviewState> | null>(null);
  const loadState = () => {
    if (!hasSession()) return Promise.resolve(SIGNED_OUT);
    if (!mine.current) {
      mine.current = myReviewState(kind, id).then(
        (s) => {
          setMineId(s.signedIn ? (s.mine?.id ?? null) : null);
          return s;
        },
        (e) => {
          mine.current = null;
          throw e;
        },
      );
    }
    return mine.current;
  };
  const forget = () => {
    mine.current = null;
  };
  const warm = () => void loadState().catch(() => {});

  // Signed-in visitors only: once the section is near the screen, find out
  // which review (if any) is theirs. Signed-out visitors cost nothing.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !initial.length || !hasSession()) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        warm();
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per ad
  }, [kind, id]);

  function openRate() {
    setNotice("");
    setConfirmDelete(false);
    setRateOpen(true);
    rateRef.current?.showModal();
  }

  async function deleteMine() {
    setDeleting(true);
    const r = await deleteMyReview(kind, id).catch(() => ({ ok: false, error: "Couldn’t delete. Try again." }));
    setDeleting(false);
    setConfirmDelete(false);
    if (!r.ok) return setNotice(r.error ?? "Couldn’t delete. Try again.");
    forget();
    setReviews((prev) => prev.filter((x) => x.id !== mineId));
    setMineId(null);
    setNotice("Your review was deleted.");
  }

  const { count, average } = summarize(reviews.map((r) => r.rating));
  // Your own review first, then everyone else's.
  const ordered = mineId ? [...reviews.filter((r) => r.id === mineId), ...reviews.filter((r) => r.id !== mineId)] : reviews;
  const list = all ? ordered : ordered.slice(0, SHOWN);

  return (
    <section ref={sectionRef} aria-labelledby="reviews-title" className="mt-16 flex max-w-3xl flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="reviews-title" className="title-2">Reviews</h2>
          {count > 0 ? (
            <p className="flex flex-wrap items-center gap-2 text-[15px] text-ink-2">
              <Stars value={average} size={18} />
              <span className="font-semibold text-ink">{average.toFixed(1)}</span>
              <span aria-label={`${count} ${count === 1 ? "review" : "reviews"}`}>({count})</span>
            </p>
          ) : (
            <p className="text-[15px] text-ink-2">No reviews yet</p>
          )}
        </div>
        <button
          type="button"
          onPointerDown={warm}
          onMouseEnter={warm}
          onFocus={warm}
          onClick={openRate}
          className="btn btn-quiet btn-sm shrink-0"
        >
          <StarShape filled size={16} /> {mineId ? "Edit review" : "Rate this"}
        </button>
      </div>

      {notice && <Alert tone="success">{notice}</Alert>}

      {count > 0 && (
        <ul className="card divide-y divide-line">
          {list.map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <Stars value={r.rating} size={15} />
                  <span className="truncate text-[14px] font-semibold">{r.reviewer_name}</span>
                  {r.id === mineId && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-semibold text-accent-ink">You</span>}
                </span>
                <time dateTime={r.created_at} className="shrink-0 text-[12.5px] text-ink-2">{shortDate(r.created_at)}</time>
              </div>
              {r.comment && <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink">{r.comment}</p>}
              {r.owner_reply && (
                <div className="mt-1 rounded-2xl bg-sunken px-4 py-3">
                  <p className="text-[12.5px] font-semibold text-ink-2">Reply from the owner</p>
                  <p className="text-[14.5px] leading-relaxed whitespace-pre-line text-ink">{r.owner_reply}</p>
                </div>
              )}
              {r.id === mineId ? (
                confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
                    <span className="text-ink-2">Delete your review?</span>
                    <button type="button" disabled={deleting} onClick={deleteMine} className="font-semibold text-accent-ink hover:underline">
                      {deleting ? "Deleting…" : "Delete"}
                    </button>
                    <button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)} className="font-semibold text-ink-2 hover:underline">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 text-[13.5px] font-semibold">
                    <button type="button" onClick={openRate} className="text-accent-ink hover:underline">
                      Edit
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(true)} className="text-ink-2 hover:underline">
                      Delete
                    </button>
                  </div>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setReportId(r.id);
                    reportRef.current?.showModal();
                  }}
                  className="self-start text-[12.5px] text-ink-2 hover:underline"
                >
                  Report
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!all && count > SHOWN && (
        <button type="button" onClick={() => setAll(true)} className="btn btn-quiet self-start">
          Show all {count} reviews
        </button>
      )}

      <dialog ref={rateRef} onClose={() => setRateOpen(false)} aria-labelledby="rate-title" className={SHEET}>
        {rateOpen && (
          <RateSheet
            kind={kind}
            id={id}
            title={title}
            load={loadState}
            forget={forget}
            onClose={() => rateRef.current?.close()}
            onSaved={(review, visible) => {
              forget();
              setMineId(review.id);
              setReviews((prev) => (visible ? [review, ...prev.filter((x) => x.id !== review.id)] : prev.filter((x) => x.id !== review.id)));
              setNotice(visible ? "Thanks! Your review is live." : "Saved.");
              rateRef.current?.close();
            }}
            onDeleted={(reviewId) => {
              forget();
              setMineId(null);
              setReviews((prev) => prev.filter((x) => x.id !== reviewId));
              setNotice("Your review was deleted.");
              rateRef.current?.close();
            }}
          />
        )}
      </dialog>

      <dialog ref={reportRef} onClose={() => setReportId(null)} aria-label="Report this review" className={SHEET}>
        {reportId && <ReportSheet reviewId={reportId} onClose={() => reportRef.current?.close()} />}
      </dialog>
    </section>
  );
}

function SheetHeader({ id, title, onClose }: { id?: string; title: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h2 id={id} className="text-[19px] leading-snug font-semibold tracking-[-0.015em]">{title}</h2>
      <button type="button" onClick={onClose} aria-label="Close" className="icon-btn size-9 shrink-0">
        <Icon name="close" size={18} stroke={2.2} />
      </button>
    </div>
  );
}

function RateSheet({
  kind,
  id,
  title,
  load,
  forget,
  onClose,
  onSaved,
  onDeleted,
}: {
  kind: Kind;
  id: string;
  title: string;
  load: () => Promise<ReviewState>;
  forget: () => void;
  onClose: () => void;
  onSaved: (review: PublicReview, visible: boolean) => void;
  onDeleted: (reviewId: string) => void;
}) {
  // Only mounted after a tap (never server-rendered), so reading the cookie here is safe.
  const [state, setState] = useState<ReviewState | null>(() => (hasSession() ? null : SIGNED_OUT));
  const [nonce, setNonce] = useState(0);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (state) return;
    let live = true;
    load()
      .then((s) => live && setState(s))
      .catch(() => live && setLoadError("Couldn’t load. Check your connection and try again."));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs again only when nonce asks for a fresh load
  }, [kind, id, nonce]);

  return (
    <div className="flex flex-col gap-4">
      <SheetHeader id="rate-title" title={`Rate ${title}`} onClose={onClose} />
      {loadError ? (
        <Alert>{loadError}</Alert>
      ) : !state ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : !state.signedIn ? (
        <>
          <p className="text-[14px] text-ink-2">Sign in with your mobile number first. It keeps reviews real.</p>
          <Suspense>
            <PhoneSignIn
              onSignedIn={() => {
                forget();
                setState(null);
                setNonce((n) => n + 1);
              }}
            />
          </Suspense>
        </>
      ) : state.blocked ? (
        <Alert>This account can’t post reviews.</Alert>
      ) : !state.verified ? (
        <Alert tone="info">
          Verify your mobile number to post a review.{" "}
          <Link href="/dashboard/profile" className="font-semibold underline">
            Verify now
          </Link>
        </Alert>
      ) : state.isOwner ? (
        <Alert tone="info">This is your ad, so you can’t rate it.</Alert>
      ) : (
        <RateForm kind={kind} id={id} mine={state.mine} onSaved={onSaved} onDeleted={onDeleted} />
      )}
    </div>
  );
}

function RateForm({
  kind,
  id,
  mine,
  onSaved,
  onDeleted,
}: {
  kind: Kind;
  id: string;
  mine: { id: string; rating: number; comment: string | null } | null;
  onSaved: (review: PublicReview, visible: boolean) => void;
  onDeleted: (reviewId: string) => void;
}) {
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const human = useTurnstile();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setError("Tap a star to rate.");
    setBusy(true);
    setError("");
    const r = await postReview({ kind, id, rating, comment }, await human.take()).catch(() => ({
      ok: false as const,
      error: "Couldn’t save. Check your connection and try again.",
    }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onSaved(r.review, r.visible);
  }

  async function remove() {
    if (!mine) return;
    setBusy(true);
    const r = await deleteMyReview(kind, id).catch(() => ({ ok: false, error: "Couldn’t delete. Try again." }));
    setBusy(false);
    if (!r.ok) return setError(r.error ?? "Couldn’t delete. Try again.");
    onDeleted(mine.id);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Your rating" className="flex items-center justify-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}, ${LABELS[n - 1]}`}
            onClick={() => setRating(n)}
            className="flex size-12 items-center justify-center rounded-full transition active:scale-90"
          >
            <StarShape filled={n <= rating} size={36} />
          </button>
        ))}
      </div>
      <p aria-live="polite" className="h-5 text-center text-[14px] font-medium text-ink-2">
        {rating ? LABELS[rating - 1] : "Tap a star"}
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="sr-only">Comment (optional)</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={COMMENT_MAX}
          rows={3}
          placeholder="Tell others how it went (optional)"
          className="field h-auto min-h-[96px] resize-none py-3"
        />
        {comment.length > COMMENT_MAX - 100 && (
          <span className="text-right text-[12px] text-ink-2">
            {comment.length} / {COMMENT_MAX}
          </span>
        )}
      </label>
      {human.widget}
      {error && <Alert>{error}</Alert>}
      <button type="submit" disabled={busy || !human.ready} className="btn btn-primary h-12">
        {busy && <Spinner />} {mine ? "Update review" : "Post review"}
      </button>
      {mine && (
        <button type="button" disabled={busy} onClick={remove} className="text-[14px] font-semibold text-ink-2 underline underline-offset-2">
          Delete my review
        </button>
      )}
    </form>
  );
}

function ReportSheet({ reviewId, onClose }: { reviewId: string; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const human = useTurnstile();

  if (done) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="text-[17px] font-semibold">Thanks, we’ll take a look.</p>
        <button type="button" onClick={onClose} className="btn btn-quiet">
          Close
        </button>
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const r = await reportReview(reviewId, reason, await human.take()).catch(() => ({ ok: false, error: "Couldn’t send. Try again." }));
        setBusy(false);
        if (!r.ok) return setError(r.error ?? "Couldn’t send. Try again.");
        setDone(true);
      }}
    >
      <SheetHeader title="Report this review" onClose={onClose} />
      <div className="flex flex-wrap gap-2">
        {REPORT_REASONS.map((x) => (
          <button key={x} type="button" aria-pressed={reason === x} onClick={() => setReason(x)} className={`chip ${reason === x ? "chip-active" : ""}`}>
            {x}
          </button>
        ))}
      </div>
      {human.widget}
      {error && <Alert>{error}</Alert>}
      <button type="submit" disabled={!reason || busy || !human.ready} className="btn btn-primary h-12">
        {busy && <Spinner />} Send report
      </button>
    </form>
  );
}
