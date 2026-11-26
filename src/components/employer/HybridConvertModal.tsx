"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { listingsApi } from "@/lib/api/listings";
import type { BudgetTypeEnum, ListingResponse } from "@/types/listings";

interface HybridConvertModalProps {
  sourceListing: ListingResponse | null;
  isOrgVerified: boolean;
  isOpen: boolean;
  onClose: () => void;
  onConverted: (sprint: ListingResponse) => void;
}

export function HybridConvertModal({
  sourceListing,
  isOrgVerified,
  isOpen,
  onClose,
  onConverted,
}: HybridConvertModalProps) {
  const [sprintTitle, setSprintTitle] = useState("");
  const [budgetType, setBudgetType] =
    useState<Extract<BudgetTypeEnum, "FIXED_PROJECT" | "HOURLY_RATE">>(
      "FIXED_PROJECT"
    );
  const [budgetMin, setBudgetMin] = useState("50000");
  const [budgetMax, setBudgetMax] = useState("100000");
  const [publishImmediately, setPublishImmediately] = useState(isOrgVerified);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !sourceListing) return;
    setSprintTitle(`${sourceListing.title} (Immediate Freelance Sprint)`);
    setBudgetType("FIXED_PROJECT");
    setBudgetMin("50000");
    setBudgetMax("100000");
    setPublishImmediately(isOrgVerified);
    setErrorMessage(null);
  }, [isOpen, sourceListing, isOrgVerified]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !sourceListing) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const minVal = Math.max(1, Math.round(Number(budgetMin) || 0));
    const maxVal = Math.max(minVal, Math.round(Number(budgetMax) || 0));

    if (minVal <= 0 || maxVal <= 0) {
      setErrorMessage("Enter a valid minimum and maximum sprint budget in INR.");
      return;
    }

    setIsSubmitting(true);
    try {
      const sprint = await listingsApi.convertToFreelance(sourceListing.id, {
        sprint_title: sprintTitle.trim() || null,
        budget_type: budgetType,
        budget_min_inr: minVal,
        budget_max_inr: maxVal,
        publish_immediately: isOrgVerified ? publishImmediately : false,
      });
      onConverted(sprint);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to convert job into a freelance sprint."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-hybrid-convert-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#031233]/70 p-0 sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#DCD7C9] bg-[#FFFFFF] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9E6B11]">
              HYBRID HIRING TOGGLE
            </p>
            <h2
              id="w24-hybrid-convert-title"
              className="mt-0.5 font-heading text-base font-extrabold text-[#031233] sm:text-lg"
            >
              Convert to Immediate Freelance Sprint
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

        <form
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6"
        >
          <div className="rounded-xl border border-[#D99B26] bg-[#FDF8EC] p-3.5 text-xs leading-relaxed text-[#78350F]">
            Need work started immediately while full-time interviews continue?
            This clones <strong>{sourceListing.title}</strong> and its required
            skills into a remote freelance project sprint.
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0B192C]">
              Freelance Sprint Title
            </label>
            <input
              type="text"
              maxLength={180}
              value={sprintTitle}
              onChange={(e) => setSprintTitle(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0B192C]">
              Sprint Budget Type
            </label>
            <select
              value={budgetType}
              onChange={(e) =>
                setBudgetType(
                  e.target.value as "FIXED_PROJECT" | "HOURLY_RATE"
                )
              }
              className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-base sm:text-xs font-bold text-[#031233] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
            >
              <option value="FIXED_PROJECT">Fixed Project Budget (₹)</option>
              <option value="HOURLY_RATE">Hourly Consulting Rate (₹ / hr)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0B192C]">
                Min Budget (₹) *
              </label>
              <input
                type="number"
                required
                min={100}
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0B192C]">
                Max Budget (₹) *
              </label>
              <input
                type="number"
                required
                min={100}
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
          </div>

          {isOrgVerified && (
            <label className="flex items-center gap-3 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="h-4 w-4 accent-[#062463] cursor-pointer"
              />
              <span className="text-xs font-bold text-[#031233]">
                Publish sprint live immediately
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2.5 border-t border-[#DCD7C9] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? "Creating Sprint..." : "Launch Freelance Sprint"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}