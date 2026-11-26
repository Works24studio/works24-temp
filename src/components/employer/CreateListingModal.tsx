"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { listingsApi } from "@/lib/api/listings";
import { normalizeSkillTokens } from "@/lib/validators/listings";
import type {
  BudgetTypeEnum,
  ListingResponse,
  ListingTypeEnum,
  ScreeningQuestionItem,
  WorkModeEnum,
} from "@/types/listings";

interface CreateListingModalProps {
  orgId: string;
  isOrgVerified: boolean;
  isOpen: boolean;
  onClose: () => void;
  onCreated: (created: ListingResponse) => void;
}

const ROLE_TYPE_OPTIONS: Array<{
  value: Extract<
    ListingTypeEnum,
    "FULL_TIME" | "BLUE_COLLAR_QUICK" | "FREELANCE_PROJECT"
  >;
  label: string;
  subtitle: string;
  defaultBudget: BudgetTypeEnum;
}> = [
  {
    value: "FULL_TIME",
    label: "Full-Time Role",
    subtitle: "Permanent position with annual or monthly salary",
    defaultBudget: "ANNUAL_CTC",
  },
  {
    value: "FREELANCE_PROJECT",
    label: "Freelance Sprint",
    subtitle: "Fixed-scope or hourly project contract",
    defaultBudget: "FIXED_PROJECT",
  },
  {
    value: "BLUE_COLLAR_QUICK",
    label: "Local Direct Role",
    subtitle: "City-based operations, retail, or field role",
    defaultBudget: "MONTHLY_SALARY",
  },
];

export function CreateListingModal({
  orgId,
  isOrgVerified,
  isOpen,
  onClose,
  onCreated,
}: CreateListingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Role & Scope
  const [listingType, setListingType] = useState<
    "FULL_TIME" | "BLUE_COLLAR_QUICK" | "FREELANCE_PROJECT"
  >("FULL_TIME");
  const [title, setTitle] = useState("");
  const [workMode, setWorkMode] = useState<WorkModeEnum>("HYBRID");
  const [locationCity, setLocationCity] = useState("");
  const [locationLocality, setLocationLocality] = useState("");
  const [openingsCount, setOpeningsCount] = useState("1");
  const [skillsInput, setSkillsInput] = useState("");
  const [description, setDescription] = useState("");

  // Step 2: Experience, Compensation & Screening Questions
  const [minExpYears, setMinExpYears] = useState("1");
  const [maxExpYears, setMaxExpYears] = useState("5");
  const [noticeMaxDays, setNoticeMaxDays] = useState("30");
  const [budgetType, setBudgetType] = useState<BudgetTypeEnum>("ANNUAL_CTC");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [questions, setQuestions] = useState<ScreeningQuestionItem[]>([]);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);
  const [publishImmediately, setPublishImmediately] = useState(isOrgVerified);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setListingType("FULL_TIME");
    setTitle("");
    setWorkMode("HYBRID");
    setLocationCity("");
    setLocationLocality("");
    setOpeningsCount("1");
    setSkillsInput("");
    setDescription("");
    setMinExpYears("1");
    setMaxExpYears("5");
    setNoticeMaxDays("30");
    setBudgetType("ANNUAL_CTC");
    setBudgetMin("");
    setBudgetMax("");
    setQuestions([]);
    setNewQuestionText("");
    setNewQuestionRequired(true);
    setPublishImmediately(isOrgVerified);
    setErrorMessage(null);
  }, [isOpen, isOrgVerified]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectRoleType = (
    val: "FULL_TIME" | "BLUE_COLLAR_QUICK" | "FREELANCE_PROJECT"
  ) => {
    setListingType(val);
    const found = ROLE_TYPE_OPTIONS.find((opt) => opt.value === val);
    if (found) setBudgetType(found.defaultBudget);
    if (val === "FREELANCE_PROJECT") {
      setWorkMode("REMOTE");
    }
  };

  const handleStepOneNext = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (title.trim().length < 4) {
      setErrorMessage("Job title must be at least 4 characters.");
      return;
    }
    if (description.trim().length < 20) {
      setErrorMessage(
        "Please write at least 20 characters describing the role and responsibilities."
      );
      return;
    }
    setStep(2);
  };

  const handleAddQuestion = () => {
    const clean = newQuestionText.trim();
    if (clean.length < 3 || questions.length >= 10) return;

    setQuestions((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}`,
        question: clean,
        required: newQuestionRequired,
      },
    ]);
    setNewQuestionText("");
    setNewQuestionRequired(true);
  };

  const handleSubmitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const minExpMonths = Math.max(0, Math.round((Number(minExpYears) || 0) * 12));
    const maxExpMonths =
      maxExpYears.trim() !== ""
        ? Math.max(minExpMonths, Math.round((Number(maxExpYears) || 0) * 12))
        : null;

    // Convert LPA to INR when budget_type === ANNUAL_CTC
    const multiplier = budgetType === "ANNUAL_CTC" ? 100_000 : 1;
    const minInr =
      budgetMin.trim() !== ""
        ? Math.round(Number(budgetMin) * multiplier)
        : null;
    const maxInr =
      budgetMax.trim() !== ""
        ? Math.round(Number(budgetMax) * multiplier)
        : null;

    if (minInr !== null && maxInr !== null && minInr > maxInr) {
      setErrorMessage("Minimum compensation cannot exceed maximum compensation.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await listingsApi.create({
        org_id: orgId,
        listing_type: listingType,
        title: title.trim(),
        description: description.trim(),
        skills_required: normalizeSkillTokens(skillsInput),
        work_mode: workMode,
        min_exp_months: minExpMonths,
        max_exp_months: maxExpMonths,
        notice_period_max_days:
          noticeMaxDays.trim() !== "" ? Number(noticeMaxDays) : null,
        budget_type: budgetType,
        budget_min_inr: minInr,
        budget_max_inr: maxInr,
        openings_count: Math.min(500, Math.max(1, Number(openingsCount) || 1)),
        location_city: locationCity.trim() || null,
        location_locality: locationLocality.trim() || null,
        screening_questions: questions,
        publish_immediately: isOrgVerified ? publishImmediately : false,
      });

      onCreated(created);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to create job listing right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-create-listing-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#031233]/70 p-0 sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#DCD7C9] bg-[#FFFFFF] sm:max-h-[88dvh] sm:rounded-2xl"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9E6B11]">
              STEP {step} OF 2 &bull; NEW REQUISITION
            </p>
            <h2
              id="w24-create-listing-title"
              className="mt-0.5 font-heading text-base font-extrabold text-[#031233] sm:text-lg"
            >
              {step === 1
                ? "Post a Job or Freelance Sprint"
                : "Compensation, Experience & Screening"}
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

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
            >
              {errorMessage}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleStepOneNext} className="space-y-4">
              {/* Role Type Selector */}
              <div>
                <span className="block text-xs font-bold text-[#0B192C]">
                  Opportunity Type *
                </span>
                <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {ROLE_TYPE_OPTIONS.map((opt) => {
                    const active = listingType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectRoleType(opt.value)}
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                            : "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233] hover:border-[#062463]"
                        }`}
                      >
                        <p className="text-xs font-extrabold">{opt.label}</p>
                        <p
                          className={`mt-0.5 text-[11px] leading-snug ${
                            active ? "text-[#CBD5E1]" : "text-[#526071]"
                          }`}
                        >
                          {opt.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Role / Project Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Backend Engineer (Python / FastAPI)"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              {/* Work Mode, City & Openings */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Work Mode *
                  </label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkModeEnum)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-base sm:text-xs font-bold text-[#031233] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
                  >
                    <option value="HYBRID">Hybrid</option>
                    <option value="ONSITE">On-Site / Office</option>
                    <option value="REMOTE">Remote / WFH</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    City
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={locationCity}
                    onChange={(e) => setLocationCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Number of Openings
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={openingsCount}
                    onChange={(e) => setOpeningsCount(e.target.value)}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Skills */}
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Required Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="python, fastapi, postgresql, docker"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Role Description &amp; Requirements *
                </label>
                <textarea
                  rows={5}
                  required
                  minLength={20}
                  maxLength={10000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe key responsibilities, must-have skills, team structure, and deliverables..."
                  className="mt-1 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 text-base sm:text-sm leading-relaxed focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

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
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
                >
                  Next: Pay &amp; Questions &rarr;
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmitListing} className="space-y-4">
              {/* Experience & Notice Period */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Min Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={minExpYears}
                    onChange={(e) => setMinExpYears(e.target.value)}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Max Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    value={maxExpYears}
                    onChange={(e) => setMaxExpYears(e.target.value)}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Max Notice Period (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={noticeMaxDays}
                    onChange={(e) => setNoticeMaxDays(e.target.value)}
                    placeholder="e.g. 30"
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Budget Type & Range */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Pay / Budget Structure
                  </label>
                  <select
                    value={budgetType}
                    onChange={(e) =>
                      setBudgetType(e.target.value as BudgetTypeEnum)
                    }
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-base sm:text-xs font-bold text-[#031233] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
                  >
                    <option value="ANNUAL_CTC">Annual CTC (Lakhs / yr)</option>
                    <option value="MONTHLY_SALARY">Monthly Salary (₹)</option>
                    <option value="FIXED_PROJECT">Fixed Project Budget (₹)</option>
                    <option value="HOURLY_RATE">Hourly Rate (₹ / hr)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    {budgetType === "ANNUAL_CTC"
                      ? "Min CTC (Lakhs)"
                      : "Minimum Amount (₹)"}
                  </label>
                  <input
                    type="number"
                    step={budgetType === "ANNUAL_CTC" ? "0.1" : "1"}
                    min={0}
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value)}
                    placeholder={budgetType === "ANNUAL_CTC" ? "12" : "50000"}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    {budgetType === "ANNUAL_CTC"
                      ? "Max CTC (Lakhs)"
                      : "Maximum Amount (₹)"}
                  </label>
                  <input
                    type="number"
                    step={budgetType === "ANNUAL_CTC" ? "0.1" : "1"}
                    min={0}
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value)}
                    placeholder={budgetType === "ANNUAL_CTC" ? "18" : "90000"}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Screening Questions Builder */}
              <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4">
                <p className="text-xs font-extrabold text-[#031233]">
                  Applicant Screening Questions (Optional)
                </p>
                <p className="mt-0.5 text-[11px] text-[#526071]">
                  Ask candidates 1–3 quick questions before they submit their
                  application.
                </p>

                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    maxLength={300}
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="e.g. How many years of production FastAPI experience do you have?"
                    className="h-10 flex-1 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 text-xs focus:border-[#062463] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="h-10 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                  >
                    + Add Question
                  </button>
                </div>

                {questions.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {questions.map((q, idx) => (
                      <li
                        key={q.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[#031233]">
                          {idx + 1}. {q.question}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuestions((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="shrink-0 font-bold text-[#991B1B] cursor-pointer"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Publish Toggle */}
              {isOrgVerified ? (
                <label className="flex items-center gap-3 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(e) => setPublishImmediately(e.target.checked)}
                    className="h-4 w-4 accent-[#062463] cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[#031233]">
                    Publish live immediately on Works24 job board
                  </span>
                </label>
              ) : (
                <div className="rounded-xl border border-[#D99B26] bg-[#FDF8EC] p-3.5 text-xs font-medium text-[#78350F]">
                  Your company verification is still pending, so this listing
                  will be saved as a <strong>Draft</strong> until your GSTIN/CIN
                  is approved.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#DCD7C9] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  &larr; Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 rounded-xl bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting
                    ? "Saving..."
                    : isOrgVerified && publishImmediately
                      ? "Publish Live Listing"
                      : "Save as Draft"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}