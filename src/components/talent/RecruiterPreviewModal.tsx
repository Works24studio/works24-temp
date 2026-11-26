"use client";

import { useEffect, useState } from "react";
import { talentApi } from "@/lib/api/talent";
import { ApiError } from "@/lib/api/client";
import type { TalentMaskedPreviewResponse } from "@/types/talent";

interface RecruiterPreviewModalProps {
  userId: string | undefined;
  isOpen: boolean;
  onClose: () => void;
}

export function RecruiterPreviewModal({
  userId,
  isOpen,
  onClose,
}: RecruiterPreviewModalProps) {
  const [preview, setPreview] = useState<TalentMaskedPreviewResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !userId) return;
    let active = true;
    setIsLoading(true);
    setErrorMsg(null);

    void talentApi
      .getPreview(userId)
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof ApiError
              ? err.detail
              : "Unable to load recruiter preview right now."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, userId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const expYears = preview ? Math.floor(preview.total_exp_months / 12) : 0;
  const expMonths = preview ? preview.total_exp_months % 12 : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-recruiter-preview-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#031233]/70 p-0 sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#DCD7C9] bg-[#FFFFFF] sm:max-h-[88dvh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9E6B11]">
              EMPLOYER SEARCH PREVIEW
            </p>
            <h2
              id="w24-recruiter-preview-title"
              className="mt-0.5 font-heading text-base font-extrabold text-[#031233] sm:text-lg"
            >
              How Recruiters See Your Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
          >
            Close
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div className="rounded-xl border border-[#D99B26] bg-[#FDF8EC] px-4 py-3 text-xs font-medium text-[#78350F]">
            Your email address, full last name, and Google Drive resume link stay
            hidden until a verified company unlocks your profile or you apply to
            their job.
          </div>

          {isLoading && (
            <p className="py-8 text-center text-xs font-bold text-[#526071]">
              Loading employer view...
            </p>
          )}

          {!isLoading && errorMsg && (
            <div className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] p-4 text-xs font-bold text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          {!isLoading && preview && (
            <div className="space-y-5">
              {/* Masked Identity Header */}
              <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-lg font-extrabold text-[#031233]">
                    {preview.display_name}
                  </h3>
                  <span className="rounded border border-[#062463] bg-[#EEF3FB] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#062463]">
                    {preview.profile_completion_pct}% Complete
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#526071]">
                  {preview.headline || "No headline added yet"}
                </p>
                <p className="mt-2 text-xs font-semibold text-[#031233]">
                  {preview.current_city || "Location not set"} &bull;{" "}
                  {expYears}y {expMonths}m experience &bull;{" "}
                  {preview.notice_period_days !== null
                    ? `${preview.notice_period_days}d notice`
                    : "Flexible notice"}
                </p>
              </div>

              {/* Masked Metrics */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#526071]">
                    Expected CTC
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-extrabold text-[#062463]">
                    {preview.expected_ctc_inr
                      ? `₹${(preview.expected_ctc_inr / 100_000).toFixed(1).replace(/\.0$/, "")}L / yr`
                      : "Not specified"}
                  </p>
                </div>

                <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#526071]">
                    Drive Resume
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#031233]">
                    {preview.has_verified_drive_resume
                      ? preview.resume_link_status === "ACCESSIBLE"
                        ? "Attached & Ready"
                        : "Attached"
                      : "Not Added"}
                  </p>
                </div>

                <div className="col-span-2 rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-3.5 sm:col-span-1">
                  <p className="text-[10px] font-bold uppercase text-[#526071]">
                    Availability
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#065F46]">
                    {preview.is_open_to_jobs ? "Actively Looking" : "Paused"}
                  </p>
                </div>
              </div>

              {/* Skills */}
              {preview.skills.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
                    Skills Shown to Recruiters
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {preview.skills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-1 text-xs font-bold text-[#062463]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Masked Experience */}
              {preview.experience_json.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
                    Work History (Current Employer Masked)
                  </p>
                  <div className="mt-2 space-y-2">
                    {preview.experience_json.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5"
                      >
                        <p className="text-xs font-extrabold text-[#031233]">
                          {exp.role}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-[#526071]">
                          {exp.company} &bull; {exp.start_date} –{" "}
                          {exp.is_current ? "Present" : exp.end_date || ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}