"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import type { ListingResponse, ListingTypeEnum } from "@/types/listings";

interface JobDetailModalProps {
  listing: ListingResponse | null;
  isOpen: boolean;
  isLoadingDetail: boolean;
  isAuthenticated: boolean;
  autoOpenApply: boolean;
  onConsumeAutoApply: () => void;
  onRequestAuth: (listing: ListingResponse) => void;
  onAppliedSuccess: (listingId: string) => void;
  onClose: () => void;
}

export function formatListingCompensation(item: ListingResponse): string {
  const min = item.budget_min_inr;
  const max = item.budget_max_inr;
  if (!min && !max) return "Disclosed on Offer";

  const fmt = (val: number) =>
    item.budget_type === "ANNUAL_CTC"
      ? `₹${(val / 100_000).toFixed(1).replace(/\.0$/, "")}L`
      : `₹${val.toLocaleString("en-IN")}`;

  const suffix: Record<ListingResponse["budget_type"], string> = {
    ANNUAL_CTC: "/yr",
    MONTHLY_SALARY: "/mo",
    FIXED_PROJECT: " fixed",
    HOURLY_RATE: "/hr",
    TIERED_GIG: " start",
  };

  if (min && max && min !== max) {
    return `${fmt(min)} – ${fmt(max)}${suffix[item.budget_type]}`;
  }
  return `${fmt(min || max || 0)}${suffix[item.budget_type]}`;
}

export function formatListingExperience(
  minMonths: number,
  maxMonths: number | null
): string {
  const minYrs = Math.floor(minMonths / 12);
  const maxYrs = maxMonths ? Math.floor(maxMonths / 12) : null;
  if (minYrs === 0 && (!maxYrs || maxYrs === 0)) return "0–1 Yrs (Fresher)";
  if (maxYrs && maxYrs > minYrs) return `${minYrs}–${maxYrs} Yrs`;
  return `${minYrs}+ Yrs`;
}

export function getListingTypeMeta(type: ListingTypeEnum): {
  label: string;
  applyCta: string;
  badgeClass: string;
} {
  switch (type) {
    case "FULL_TIME":
      return {
        label: "FULL-TIME",
        applyCta: "Apply Now",
        badgeClass: "border-[#062463] bg-[#062463] text-[#FFFFFF]",
      };
    case "FREELANCE_PROJECT":
      return {
        label: "FREELANCE SPRINT",
        applyCta: "Apply & Submit Bid",
        badgeClass: "border-[#D99B26] bg-[#D99B26] text-[#031233]",
      };
    case "FREELANCE_GIG":
      return {
        label: "SERVICE GIG",
        applyCta: "Select Tier & Apply",
        badgeClass: "border-[#031233] bg-[#031233] text-[#F4C95D]",
      };
    case "BLUE_COLLAR_QUICK":
      return {
        label: "LOCAL DIRECT",
        applyCta: "Apply Now",
        badgeClass: "border-[#DCD7C9] bg-[#F3F1EC] text-[#0B192C]",
      };
  }
}

export function JobDetailModal({
  listing,
  isOpen,
  isLoadingDetail,
  isAuthenticated,
  autoOpenApply,
  onConsumeAutoApply,
  onRequestAuth,
  onAppliedSuccess,
  onClose,
}: JobDetailModalProps) {
  const [applyFormOpen, setApplyFormOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("14");
  const [selectedTier, setSelectedTier] = useState<
    "BASIC" | "STANDARD" | "PREMIUM"
  >("BASIC");
  const [screeningAnswers, setScreeningAnswers] = useState<
    Record<string, string>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const applySectionRef = useRef<HTMLFormElement>(null);
  const onRequestAuthRef = useRef(onRequestAuth);
  const onConsumeAutoApplyRef = useRef(onConsumeAutoApply);
  const listingRef = useRef(listing);
  onRequestAuthRef.current = onRequestAuth;
  onConsumeAutoApplyRef.current = onConsumeAutoApply;
  listingRef.current = listing;

  const listingId = listing?.id ?? null;
  const listingHasApplied = listing?.has_applied ?? false;
  const listingMinBudget = listing?.budget_min_inr ?? null;

  useEffect(() => {
    if (!isOpen || !listingId) return;
    setCoverNote("");
    setBidAmount(listingMinBudget ? String(listingMinBudget) : "");
    setEstimatedDays("14");
    setSelectedTier("BASIC");
    setScreeningAnswers({});
    setFeedback(null);

    if (autoOpenApply && !listingHasApplied) {
      if (isAuthenticated) {
        setApplyFormOpen(true);
      } else if (listingRef.current) {
        onRequestAuthRef.current(listingRef.current);
      }
      onConsumeAutoApplyRef.current();
    } else {
      setApplyFormOpen(false);
    }
  }, [
    isOpen,
    listingId,
    listingMinBudget,
    listingHasApplied,
    autoOpenApply,
    isAuthenticated,
  ]);

  // Smoothly focus the inline apply form when opened
  useEffect(() => {
    if (applyFormOpen && applySectionRef.current) {
      applySectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [applyFormOpen]);

  // Schema.org JobPosting JSON-LD for Google Jobs SEO indexing
  const jobPostingJsonLd = useMemo(() => {
    if (!listing) return null;
    const employmentTypeMap: Record<ListingTypeEnum, string> = {
      FULL_TIME: "FULL_TIME",
      FREELANCE_PROJECT: "CONTRACTOR",
      FREELANCE_GIG: "CONTRACTOR",
      BLUE_COLLAR_QUICK: "FULL_TIME",
    };

    return {
      "@context": "https://schema.org/",
      "@type": "JobPosting",
      title: listing.title,
      description: listing.description,
      datePosted: listing.published_at || listing.created_at,
      employmentType: employmentTypeMap[listing.listing_type],
      jobLocationType: listing.work_mode === "REMOTE" ? "TELECOMMUTE" : undefined,
      jobLocation: listing.location_city
        ? {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: listing.location_city,
              addressCountry: "IN",
            },
          }
        : undefined,
      baseSalary:
        listing.budget_min_inr || listing.budget_max_inr
          ? {
              "@type": "MonetaryAmount",
              currency: "INR",
              value: {
                "@type": "QuantitativeValue",
                minValue: listing.budget_min_inr ?? undefined,
                maxValue: listing.budget_max_inr ?? undefined,
                unitText:
                  listing.budget_type === "ANNUAL_CTC"
                    ? "YEAR"
                    : listing.budget_type === "MONTHLY_SALARY"
                      ? "MONTH"
                      : listing.budget_type === "HOURLY_RATE"
                        ? "HOUR"
                        : "ONE_TIME",
              },
            }
          : undefined,
      skills: listing.skills_required.join(", "),
      hiringOrganization: {
        "@type": "Organization",
        name: "Works24 Verified Employer",
        sameAs: "https://works24.in",
      },
    };
  }, [listing]);

  if (!isOpen || !listing) return null;

  const meta = getListingTypeMeta(listing.listing_type);

  const keyMetrics = [
    {
      label: "COMPENSATION",
      value: formatListingCompensation(listing),
      sub:
        listing.budget_type === "ANNUAL_CTC"
          ? "Annual CTC"
          : listing.budget_type === "MONTHLY_SALARY"
            ? "Monthly Salary"
            : listing.budget_type === "HOURLY_RATE"
              ? "Hourly Rate"
              : "Project Budget",
      highlight: true,
    },
    {
      label: "EXPERIENCE",
      value: formatListingExperience(
        listing.min_exp_months,
        listing.max_exp_months
      ),
      sub: "Relevant background",
      highlight: false,
    },
    {
      label: "NOTICE PERIOD",
      value:
        listing.notice_period_max_days !== null
          ? listing.notice_period_max_days === 0
            ? "Immediate"
            : `Up to ${listing.notice_period_max_days} Days`
          : "Flexible",
      sub: "Joining window",
      highlight: false,
    },
    {
      label: "OPENINGS",
      value: `${listing.openings_count} Position${listing.openings_count === 1 ? "" : "s"}`,
      sub: `${listing.applications_count} applied`,
      highlight: false,
    },
  ];

  const handleApplyTrigger = () => {
    if (!isAuthenticated) {
      onRequestAuth(listing);
      return;
    }
    setFeedback(null);
    setApplyFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequestAuth(listing);
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await listingsApi.applyOrBid(listing.id, {
        cover_note: coverNote.trim() || null,
        screening_answers: screeningAnswers,
        bid_amount_inr:
          listing.listing_type === "FREELANCE_PROJECT" && bidAmount
            ? Number(bidAmount)
            : null,
        estimated_days:
          listing.listing_type === "FREELANCE_PROJECT" && estimatedDays
            ? Number(estimatedDays)
            : null,
        selected_gig_tier:
          listing.listing_type === "FREELANCE_GIG" ? selectedTier : null,
      });

      setApplyFormOpen(false);
      onAppliedSuccess(listing.id);
      setFeedback({
        ok: true,
        text: "Application submitted. Your structured profile and Google Drive resume link have been delivered to the hiring team.",
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text:
          err instanceof ApiError
            ? err.detail
            : "Unable to submit application. Please verify your profile and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-job-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#031233]/70 p-0 sm:items-center sm:p-6"
    >
      {jobPostingJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd) }}
        />
      )}

      {/* Popup Dialog Container (Mobile Bottom Sheet -> Desktop Centered Modal) */}
      <article
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-[#DCD7C9] bg-[#FFFFFF] sm:max-h-[88dvh] sm:rounded-2xl"
      >
        {/* Fixed Popup Header */}
        <header className="shrink-0 border-b border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex rounded-md border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>

                {listing.boost_expires_at && (
                  <span className="inline-flex rounded-md border border-[#D99B26] bg-[#FDF8EC] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
                    Featured Priority
                  </span>
                )}

                {listing.hybrid_converted_from_id && (
                  <span className="inline-flex rounded-md border border-[#062463] bg-[#EEF3FB] px-2.5 py-0.5 text-[10px] font-bold text-[#062463]">
                    Hybrid Sprint
                  </span>
                )}
              </div>

              <h2
                id="w24-job-modal-title"
                className="mt-2.5 break-words font-heading text-lg font-extrabold leading-snug text-[#031233] sm:text-2xl"
              >
                {listing.title}
              </h2>

              <p className="mt-1 text-xs font-medium text-[#526071] sm:text-sm">
                {listing.location_city || "Remote / Pan-India"}
                {listing.location_locality
                  ? `, ${listing.location_locality}`
                  : ""}
                {" • "}
                <span className="font-bold text-[#0B192C]">
                  {listing.work_mode}
                </span>
                {listing.distance_km !== null
                  ? ` • ${listing.distance_km} km away`
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close job popup"
              className="h-10 shrink-0 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] cursor-pointer"
            >
              Close
            </button>
          </div>
        </header>

        {/* Scrollable Popup Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {/* Submission Alert Banner */}
          {feedback && (
            <div
              role="alert"
              className={`rounded-xl border px-4 py-3 text-xs font-bold leading-relaxed ${
                feedback.ok
                  ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                  : "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Aligned 4-Card Role Benchmark Strip */}
          <section aria-label="Role benchmarks">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {keyMetrics.map((metric) => (
                <div
                  key={metric.label}
                  className={`flex min-h-[90px] flex-col justify-between rounded-xl border p-3.5 sm:p-4 ${
                    metric.highlight
                      ? "border-[#062463] bg-[#EEF3FB]"
                      : "border-[#DCD7C9] bg-[#FAF9F6]"
                  }`}
                >
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#526071]">
                    {metric.label}
                  </p>
                  <p
                    className={`tabular-figures mt-1 text-sm font-extrabold leading-snug ${
                      metric.highlight ? "text-[#062463]" : "text-[#031233]"
                    }`}
                  >
                    {metric.value}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#526071]">
                    {metric.sub}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Inline Polymorphic Application Form (Opens inside popup when Apply is clicked) */}
          {applyFormOpen && isAuthenticated && !listing.has_applied && (
            <form
              ref={applySectionRef}
              onSubmit={handleSubmit}
              className="space-y-4 rounded-xl border-2 border-[#062463] bg-[#FAF9F6] p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#DCD7C9] pb-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9E6B11]">
                    DIRECT SUBMISSION
                  </p>
                  <h3 className="mt-0.5 font-heading text-base font-extrabold text-[#031233]">
                    {listing.listing_type === "FREELANCE_PROJECT"
                      ? "Submit Freelance Sprint Bid"
                      : listing.listing_type === "FREELANCE_GIG"
                        ? "Choose Service Package Tier"
                        : "Complete Job Application"}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setApplyFormOpen(false)}
                  className="min-h-9 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#526071] hover:text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {listing.listing_type === "FREELANCE_PROJECT" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Proposed Bid (INR) *
                    </label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      className="tabular-figures mt-1 h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-base sm:text-sm font-semibold focus:border-[#062463] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Estimated Delivery (Days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={estimatedDays}
                      onChange={(e) => setEstimatedDays(e.target.value)}
                      className="tabular-figures mt-1 h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-base sm:text-sm font-semibold focus:border-[#062463] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {listing.listing_type === "FREELANCE_GIG" && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(["BASIC", "STANDARD", "PREMIUM"] as const).map((tierKey) => {
                    const pkg = listing.gig_packages?.[tierKey];
                    if (!pkg) return null;
                    const active = selectedTier === tierKey;
                    return (
                      <button
                        key={tierKey}
                        type="button"
                        onClick={() => setSelectedTier(tierKey)}
                        className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[#062463] bg-[#EEF3FB]"
                            : "border-[#DCD7C9] bg-[#FFFFFF]"
                        }`}
                      >
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
                          {tierKey}
                        </p>
                        <p className="tabular-figures mt-1 text-sm font-extrabold text-[#031233]">
                          ₹{pkg.price_inr.toLocaleString("en-IN")}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#526071]">
                          {pkg.delivery_days}d &bull; {pkg.revisions} rev
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {listing.screening_questions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    {q.question} {q.required ? "*" : ""}
                  </label>
                  <input
                    type="text"
                    required={q.required}
                    value={screeningAnswers[q.id] || ""}
                    onChange={(e) =>
                      setScreeningAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    className="mt-1 h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:outline-none"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Pitch (Optional)
                </label>
                <textarea
                  rows={3}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Summarize your relevant experience, notice period readiness, or key projects..."
                  className="mt-1 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] p-3.5 text-base sm:text-sm focus:border-[#062463] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                <p className="text-[11px] font-medium text-[#526071]">
                  Your verified profile &amp; Google Drive resume link are
                  attached automatically.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 w-full shrink-0 rounded-lg bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:bg-[#94A3B8] sm:w-auto cursor-pointer"
                >
                  {isSubmitting
                    ? "Submitting..."
                    : "Confirm & Submit Application"}
                </button>
              </div>
            </form>
          )}

          {/* Required Skills */}
          {listing.skills_required.length > 0 && (
            <section aria-label="Required skills">
              <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#526071]">
                Required Skills
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {listing.skills_required.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-[#062463]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Service Package Tiers (if FREELANCE_GIG) */}
          {listing.listing_type === "FREELANCE_GIG" &&
            Object.keys(listing.gig_packages || {}).length > 0 && (
              <section aria-label="Service package tiers">
                <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#526071]">
                  Service Package Tiers
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(["BASIC", "STANDARD", "PREMIUM"] as const).map((tier) => {
                    const pkg = listing.gig_packages?.[tier];
                    if (!pkg) return null;
                    return (
                      <div
                        key={tier}
                        className="flex flex-col justify-between rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4"
                      >
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
                            {tier} &bull; {pkg.title}
                          </p>
                          <p className="tabular-figures mt-1 text-base font-extrabold text-[#031233]">
                            ₹{pkg.price_inr.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <p className="mt-2 text-xs text-[#526071]">
                          {pkg.delivery_days} days delivery &bull; {pkg.revisions}{" "}
                          revisions
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

          {/* Full Role Description */}
          <section
            aria-label="Role description"
            className="border-t border-[#DCD7C9] pt-5"
          >
            <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#526071]">
              About the Role
            </h3>
            <div className="mt-3 break-words whitespace-pre-line text-sm leading-relaxed text-[#0B192C]">
              {listing.description}
            </div>
          </section>

          {/* Screening Questions Preview */}
          {listing.screening_questions.length > 0 && (
            <section
              aria-label="Screening questions"
              className="border-t border-[#DCD7C9] pt-5"
            >
              <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#526071]">
                Employer Screening Questions ({listing.screening_questions.length})
              </h3>
              <ul className="mt-2.5 space-y-2">
                {listing.screening_questions.map((q, idx) => (
                  <li
                    key={q.id}
                    className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-4 py-3 text-xs font-medium text-[#0B192C]"
                  >
                    <span className="font-mono font-bold text-[#062463]">
                      0{idx + 1}.
                    </span>{" "}
                    {q.question}
                    {q.required && (
                      <span className="ml-2 text-[10px] font-extrabold uppercase text-[#9E6B11]">
                        Required
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Fixed Sticky Popup Footer (Always Accessible on Mobile & Desktop) */}
        <footer className="flex shrink-0 flex-col justify-between gap-3 border-t border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-center justify-between gap-3 text-[11px] font-medium text-[#526071] sm:justify-start">
            <span>
              {isLoadingDetail
                ? "Syncing live stats..."
                : `${listing.views_count} views`}
            </span>
            {isAuthenticated && (
              <Link
                href="/profile"
                className="font-bold text-[#062463] underline"
              >
                Review Resume Link
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {listing.has_applied ? (
              <>
                <span className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[#059669] bg-[#ECFDF5] px-5 text-xs font-extrabold text-[#065F46] sm:flex-none">
                  Applied &#10003;
                </span>
                {isAuthenticated && (
                  <Link
                    href="/applications"
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] sm:flex-none"
                  >
                    Track Status
                  </Link>
                )}
              </>
            ) : !applyFormOpen ? (
              <button
                type="button"
                onClick={handleApplyTrigger}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] sm:w-auto cursor-pointer"
              >
                {isAuthenticated ? meta.applyCta : "Sign In & Apply Now"}
              </button>
            ) : null}
          </div>
        </footer>
      </article>
    </div>
  );
}