"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { listingsApi } from "@/lib/api/listings";
import type {
  ApplicationProposalResponse,
  ApplicationStatusEnum,
  ScreeningQuestionItem,
} from "@/types/listings";
import type { TalentMaskedPreviewResponse } from "@/types/talent";

interface ApplicantReviewDrawerProps {
  listingId: string;
  screeningQuestions: ScreeningQuestionItem[];
  applicant: ApplicationProposalResponse | null;
  candidatePreview: TalentMaskedPreviewResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: (updated: ApplicationProposalResponse) => void;
}

const STAGE_OPTIONS: Array<{
  value: ApplicationStatusEnum;
  label: string;
}> = [
  { value: "APPLIED", label: "Applied" },
  { value: "VIEWED", label: "Viewed" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEW", label: "Interview" },
  { value: "OFFERED", label: "Offered" },
  { value: "HIRED", label: "Hired" },
  { value: "REJECTED", label: "Not Selected" },
];

export function ApplicantReviewDrawer({
  listingId,
  screeningQuestions,
  applicant,
  candidatePreview,
  isOpen,
  onClose,
  onUpdated,
}: ApplicantReviewDrawerProps) {
  const [selectedStage, setSelectedStage] =
    useState<ApplicationStatusEnum>("VIEWED");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !applicant) return;
    setSelectedStage(applicant.status);
    setNotes(applicant.employer_notes || "");
    setErrorMessage(null);
  }, [isOpen, applicant]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !applicant) return null;

  const expYears = candidatePreview
    ? Math.floor(candidatePreview.total_exp_months / 12)
    : 0;
  const expMonths = candidatePreview
    ? candidatePreview.total_exp_months % 12
    : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSaving(true);

    try {
      const updated = await listingsApi.updateApplicantStage(
        listingId,
        applicant.id,
        {
          status: selectedStage,
          employer_notes: notes.trim() || null,
        }
      );
      onUpdated(updated);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to update applicant stage right now."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-applicant-drawer-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#031233]/70 sm:items-stretch"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border-l border-[#DCD7C9] bg-[#FFFFFF] sm:h-full sm:max-h-full sm:rounded-none"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9E6B11]">
              APPLICANT #{applicant.id.slice(0, 8).toUpperCase()}
            </p>
            <h2
              id="w24-applicant-drawer-title"
              className="mt-0.5 truncate font-heading text-base font-extrabold text-[#031233] sm:text-lg"
            >
              {candidatePreview?.display_name ||
                `Candidate #${applicant.talent_user_id.slice(0, 6).toUpperCase()}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 shrink-0 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
          >
            Close
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
            >
              {errorMessage}
            </div>
          )}

          {/* Candidate Summary Card */}
          <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold text-[#031233]">
              {candidatePreview?.headline || "Candidate profile summary"}
            </p>
            <p className="mt-1 text-xs font-medium text-[#526071]">
              {candidatePreview?.current_city || "Location not specified"} &bull;{" "}
              {expYears}y {expMonths}m experience &bull;{" "}
              {candidatePreview?.notice_period_days !== null &&
              candidatePreview?.notice_period_days !== undefined
                ? candidatePreview.notice_period_days === 0
                  ? "Immediate Joiner"
                  : `${candidatePreview.notice_period_days}d notice`
                : "Flexible notice"}
            </p>

            {candidatePreview?.expected_ctc_inr && (
              <p className="mt-1.5 text-xs font-bold text-[#062463]">
                Expected Annual CTC: ₹
                {(candidatePreview.expected_ctc_inr / 100_000)
                  .toFixed(1)
                  .replace(/\.0$/, "")}
                L / yr
              </p>
            )}

            {candidatePreview && candidatePreview.skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {candidatePreview.skills.slice(0, 12).map((sk) => (
                  <span
                    key={sk}
                    className="rounded border border-[#DCD7C9] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-bold text-[#062463]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Attached Google Drive Resume */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-4">
            <div>
              <p className="text-xs font-extrabold text-[#031233]">
                Submitted Google Drive Resume
              </p>
              <p className="mt-0.5 text-[11px] text-[#526071]">
                Applied on{" "}
                {new Date(applicant.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>

            {applicant.snapshot_drive_url ? (
              <a
                href={applicant.snapshot_drive_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
              >
                Open Resume PDF / Doc &rarr;
              </a>
            ) : (
              <span className="text-xs font-medium text-[#526071]">
                No Drive link attached
              </span>
            )}
          </div>

          {/* Freelance Bid / Gig Info (if applicable) */}
          {applicant.bid_amount_inr !== null && (
            <div className="rounded-xl border border-[#D99B26] bg-[#FDF8EC] p-4 text-xs">
              <p className="font-extrabold text-[#9E6B11]">
                PROPOSED SPRINT / GIG QUOTE
              </p>
              <p className="tabular-figures mt-1 text-sm font-extrabold text-[#031233]">
                ₹{applicant.bid_amount_inr.toLocaleString("en-IN")}
                {applicant.estimated_days
                  ? ` • Delivery in ${applicant.estimated_days} days`
                  : ""}
                {applicant.selected_gig_tier
                  ? ` • ${applicant.selected_gig_tier} Tier`
                  : ""}
              </p>
            </div>
          )}

          {/* Cover Note */}
          {applicant.cover_note && (
            <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
                Candidate Cover Note
              </p>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#0B192C]">
                {applicant.cover_note}
              </p>
            </div>
          )}

          {/* Screening Question Answers */}
          {applicant.screening_answers &&
            Object.keys(applicant.screening_answers).length > 0 && (
              <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
                  Screening Answers
                </p>
                <ul className="mt-2 space-y-2.5">
                  {Object.entries(applicant.screening_answers).map(
                    ([qId, answer]) => {
                      const questionLabel =
                        screeningQuestions.find((q) => q.id === qId)
                          ?.question || `Question (${qId})`;
                      return (
                        <li
                          key={qId}
                          className="rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3 text-xs"
                        >
                          <p className="font-bold text-[#031233]">
                            {questionLabel}
                          </p>
                          <p className="mt-1 text-[#0B192C]">{answer}</p>
                        </li>
                      );
                    }
                  )}
                </ul>
              </div>
            )}

          {/* Stage Transition & Private Notes Form */}
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-xl border-2 border-[#062463] bg-[#FFFFFF] p-4"
          >
            <div>
              <label className="block text-xs font-extrabold text-[#031233]">
                Move Candidate to Hiring Stage
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {STAGE_OPTIONS.map((st) => {
                  const active = selectedStage === st.value;
                  const isReject = st.value === "REJECTED";
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => setSelectedStage(st.value)}
                      className={`h-9 rounded-lg border px-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? isReject
                            ? "border-[#DC2626] bg-[#DC2626] text-[#FFFFFF]"
                            : "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                          : "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233] hover:border-[#062463]"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0B192C]">
                Private Recruiter &amp; Interview Notes (Internal Only)
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add interview feedback, salary expectations, or availability notes..."
                className="mt-1 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3 text-base sm:text-xs leading-relaxed focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-[#DCD7C9] px-4 text-xs font-bold text-[#031233] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
              >
                {isSaving ? "Updating..." : "Save Stage & Notes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}