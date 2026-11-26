"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QuickAuthModal } from "@/components/auth/QuickAuthModal";
import { useAuth } from "@/hooks/useAuth";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import type { ListingResponse, ListingTypeEnum } from "@/types/listings";

const FILTER_TABS: Array<{ id: "ALL" | ListingTypeEnum; label: string }> = [
  { id: "ALL", label: "All Active" },
  { id: "FULL_TIME", label: "Full-Time" },
  { id: "FREELANCE_PROJECT", label: "Freelance Sprints" },
  { id: "FREELANCE_GIG", label: "Service Gigs" },
  { id: "BLUE_COLLAR_QUICK", label: "Local Direct" },
];

function formatCompensation(item: ListingResponse): string {
  const min = item.budget_min_inr;
  const max = item.budget_max_inr;
  if (!min && !max) return "Compensation Undisclosed";

  const fmt = (val: number) =>
    item.budget_type === "ANNUAL_CTC"
      ? `₹${(val / 100_000).toFixed(1).replace(/\.0$/, "")}L`
      : `₹${val.toLocaleString("en-IN")}`;

  const suffix: Record<ListingResponse["budget_type"], string> = {
    ANNUAL_CTC: " / YR",
    MONTHLY_SALARY: " / MON",
    FIXED_PROJECT: " FIXED",
    HOURLY_RATE: " / HR",
    TIERED_GIG: " STARTING",
  };

  if (min && max && min !== max) {
    return `${fmt(min)} – ${fmt(max)}${suffix[item.budget_type]}`;
  }
  return `${fmt(min || max || 0)}${suffix[item.budget_type]}`;
}

function formatExperience(minMonths: number, maxMonths: number | null): string {
  const minYrs = Math.floor(minMonths / 12);
  const maxYrs = maxMonths ? Math.floor(maxMonths / 12) : null;
  if (minYrs === 0 && (!maxYrs || maxYrs === 0)) return "Fresher / 0–1 Yrs";
  if (maxYrs && maxYrs > minYrs) return `${minYrs}–${maxYrs} Yrs`;
  return `${minYrs}+ Yrs`;
}

function getTypeMeta(type: ListingTypeEnum): {
  label: string;
  applyLabel: string;
  badgeStyle: string;
} {
  switch (type) {
    case "FULL_TIME":
      return {
        label: "FULL-TIME",
        applyLabel: "Apply Now",
        badgeStyle: "border-[#062463] bg-[#062463] text-[#FFFFFF]",
      };
    case "FREELANCE_PROJECT":
      return {
        label: "FREELANCE SPRINT",
        applyLabel: "Apply & Bid",
        badgeStyle: "border-[#D99B26] bg-[#D99B26] text-[#031233]",
      };
    case "FREELANCE_GIG":
      return {
        label: "SERVICE GIG",
        applyLabel: "Order Gig",
        badgeStyle: "border-[#031233] bg-[#031233] text-[#F4C95D]",
      };
    case "BLUE_COLLAR_QUICK":
      return {
        label: "LOCAL DIRECT",
        applyLabel: "Apply Now",
        badgeStyle: "border-[#DCD7C9] bg-[#F3F1EC] text-[#0B192C]",
      };
  }
}

export function FeaturedOpportunities() {
  const { isAuthenticated, isInitializing } = useAuth();

  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [activeFilter, setActiveFilter] = useState<"ALL" | ListingTypeEnum>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [requiresSignIn, setRequiresSignIn] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const [inspectedJob, setInspectedJob] = useState<ListingResponse | null>(null);
  const [showApplyFormInModal, setShowApplyFormInModal] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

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
  const [submitFeedback, setSubmitFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  const [pendingActionJob, setPendingActionJob] =
    useState<ListingResponse | null>(null);
  const [pendingIntent, setPendingIntent] = useState<"VIEW" | "APPLY">("APPLY");
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadFeaturedOpportunities = useCallback(async () => {
    setIsLoading(true);
    setRequiresSignIn(false);
    try {
      const data = await listingsApi.search({
        listing_type: activeFilter === "ALL" ? undefined : activeFilter,
        limit: 24,
        offset: 0,
      });
      setListings(data);
      setActiveIndex(0);
      if (trackRef.current) {
        trackRef.current.scrollTo({ left: 0, behavior: "smooth" });
      }
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setRequiresSignIn(true);
        setListings([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    if (isInitializing) return;
    void loadFeaturedOpportunities();
  }, [isInitializing, loadFeaturedOpportunities]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && inspectedJob) {
        setInspectedJob(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectedJob]);

  const slideToIndex = (targetIdx: number) => {
    const container = trackRef.current;
    if (!container || listings.length === 0) return;

    const clamped = Math.max(0, Math.min(listings.length - 1, targetIdx));
    const cardEl = container.children[clamped] as HTMLElement | undefined;
    if (cardEl) {
      container.scrollTo({
        left: cardEl.offsetLeft - container.offsetLeft,
        behavior: "smooth",
      });
    }
    setActiveIndex(clamped);
  };

  const handleTrackScroll = () => {
    const container = trackRef.current;
    if (!container || listings.length === 0) return;
    const firstCard = container.children[0] as HTMLElement | undefined;
    if (!firstCard) return;

    const stepWidth = firstCard.offsetWidth + 16;
    const idx = Math.round(container.scrollLeft / Math.max(1, stepWidth));
    setActiveIndex(Math.max(0, Math.min(listings.length - 1, idx)));
  };

  const openJobPopup = async (
    item: ListingResponse,
    openApplyDirectly: boolean
  ) => {
    setInspectedJob(item);
    setShowApplyFormInModal(openApplyDirectly);
    setCoverNote("");
    setBidAmount(item.budget_min_inr ? String(item.budget_min_inr) : "");
    setEstimatedDays("14");
    setSelectedTier("BASIC");
    setScreeningAnswers({});
    setSubmitFeedback(null);

    setIsLoadingDetail(true);
    try {
      const freshDetail = await listingsApi.getDetail(item.id);
      setInspectedJob(freshDetail);
      setListings((prev) =>
        prev.map((row) => (row.id === freshDetail.id ? freshDetail : row))
      );
    } catch {
      // Keep cached item if detail refresh fails transiently
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleViewJobClick = (item: ListingResponse) => {
    void openJobPopup(item, false);
  };

  const handleApplyClick = (item: ListingResponse) => {
    if (!isAuthenticated) {
      setPendingActionJob(item);
      setPendingIntent("APPLY");
      setAuthModalOpen(true);
      return;
    }
    void openJobPopup(item, true);
  };

  const handleAuthCompleted = () => {
    setAuthModalOpen(false);
    void loadFeaturedOpportunities();
    if (pendingActionJob) {
      const target = pendingActionJob;
      const shouldOpenApply = pendingIntent === "APPLY";
      setPendingActionJob(null);
      void openJobPopup(target, shouldOpenApply);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedJob) return;

    if (!isAuthenticated) {
      const target = inspectedJob;
      setInspectedJob(null);
      setPendingActionJob(target);
      setPendingIntent("APPLY");
      setAuthModalOpen(true);
      return;
    }

    setIsSubmitting(true);
    setSubmitFeedback(null);

    try {
      await listingsApi.applyOrBid(inspectedJob.id, {
        cover_note: coverNote.trim() || null,
        screening_answers: screeningAnswers,
        bid_amount_inr:
          inspectedJob.listing_type === "FREELANCE_PROJECT" && bidAmount
            ? Number(bidAmount)
            : null,
        estimated_days:
          inspectedJob.listing_type === "FREELANCE_PROJECT" && estimatedDays
            ? Number(estimatedDays)
            : null,
        selected_gig_tier:
          inspectedJob.listing_type === "FREELANCE_GIG" ? selectedTier : null,
      });

      setInspectedJob((prev) =>
        prev
          ? {
              ...prev,
              has_applied: true,
              applications_count: prev.applications_count + 1,
            }
          : null
      );
      setListings((prev) =>
        prev.map((row) =>
          row.id === inspectedJob.id
            ? {
                ...row,
                has_applied: true,
                applications_count: row.applications_count + 1,
              }
            : row
        )
      );
      setShowApplyFormInModal(false);
      setSubmitFeedback({
        ok: true,
        msg: "Application submitted. Your structured profile and Google Drive resume link are now with the hiring team.",
      });
    } catch (err) {
      setSubmitFeedback({
        ok: false,
        msg:
          err instanceof ApiError
            ? err.detail
            : "Unable to submit application. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeSlideCount = useMemo(() => listings.length, [listings.length]);

  return (
    <section
      aria-labelledby="w24-active-hiring-heading"
      className="w-full border-t border-[#DCD7C9] bg-[#FAF9F6] py-14 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-12">
        {/* Centered Header & Category Filter Strip */}
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <span className="inline-block rounded-md border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#062463]">
            LIVE FEED
          </span>

          <h2
            id="w24-active-hiring-heading"
            className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-[#031233] sm:text-3xl lg:text-4xl"
          >
            Active <span className="text-[#D99B26]">Hiring</span>
          </h2>

          <p className="mt-2 text-xs font-medium leading-relaxed text-[#526071] sm:text-sm">
            Verified full-time requisitions, freelance sprints, and direct openings hiring now.
          </p>

          {/* Solid Category Filter Buttons */}
          <div className="no-scrollbar mt-6 flex max-w-full items-center justify-start gap-2 overflow-x-auto pb-1 sm:justify-center">
            {FILTER_TABS.map((tab) => {
              const isSelected = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`h-9 shrink-0 rounded-lg border px-4 text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                      : "border-[#DCD7C9] bg-[#FFFFFF] text-[#0B192C] hover:border-[#062463] hover:text-[#062463]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Loading Skeletons */}
        {isLoading && (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="flex h-76 flex-col justify-between rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-6"
              >
                <div>
                  <div className="h-5 w-28 rounded-md bg-[#F3F1EC]" />
                  <div className="mt-4 h-5 w-4/5 rounded-md bg-[#F3F1EC]" />
                  <div className="mt-2.5 h-3.5 w-1/2 rounded-md bg-[#F3F1EC]" />
                  <div className="mt-5 h-10 w-full rounded-md bg-[#F3F1EC]" />
                </div>
                <div className="h-10 w-full rounded-lg bg-[#F3F1EC]" />
              </div>
            ))}
          </div>
        )}

        {/* Solid Guest Auth Card */}
        {!isLoading && requiresSignIn && (
          <div className="mx-auto mt-8 max-w-xl rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center shadow-sm sm:p-10">
            <h3 className="font-heading text-xl font-bold text-[#031233]">
              Sign in to view active hiring opportunities
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#526071] sm:text-sm">
              Log in with your candidate account to inspect full role details and apply in one click.
            </p>
            <button
              type="button"
              onClick={() => {
                setPendingActionJob(null);
                setAuthModalOpen(true);
              }}
              className="mt-5 inline-flex h-11 items-center justify-center rounded-lg bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer"
            >
              Sign In to Explore Roles
            </button>
          </div>
        )}

        {/* Solid Empty State */}
        {!isLoading && !requiresSignIn && listings.length === 0 && (
          <div className="mx-auto mt-8 max-w-xl rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center">
            <p className="text-sm font-bold text-[#031233]">
              No active opportunities in this category right now.
            </p>
            {activeFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => setActiveFilter("ALL")}
                className="mt-4 h-10 rounded-lg bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer"
              >
                Show All Active Opportunities
              </button>
            )}
          </div>
        )}

        {/* 1-by-1 Horizontal Snap Carousel */}
        {!isLoading && listings.length > 0 && (
          <div className="mt-8">
            <div
              ref={trackRef}
              onScroll={handleTrackScroll}
              className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scroll-smooth"
            >
              {listings.map((item) => {
                const meta = getTypeMeta(item.listing_type);
                const isBoosted = Boolean(item.boost_expires_at);

                return (
                  <article
                    key={item.id}
                    className="flex w-full shrink-0 snap-start flex-col justify-between rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-150 hover:border-[#062463] sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]"
                  >
                    <div>
                      {/* Top Badge & Work Mode Row */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex h-6 items-center rounded-md border px-2.5 text-[10px] font-extrabold uppercase tracking-wider ${meta.badgeStyle}`}
                          >
                            {meta.label}
                          </span>
                          {isBoosted && (
                            <span className="inline-flex h-6 items-center rounded-md border border-[#D99B26] bg-[#FDF8EC] px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
                              FEATURED
                            </span>
                          )}
                        </div>

                        <span className="shrink-0 rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                          {item.work_mode}
                        </span>
                      </div>

                      {/* Fixed 2-Line Title Slot for Horizontal Card Alignment */}
                      <h3 className="mt-4 line-clamp-2 min-h-[3.25rem] font-heading text-lg font-bold leading-snug text-[#031233]">
                        {item.title}
                      </h3>

                      {/* Location & Experience */}
                      <p className="mt-1.5 truncate text-xs font-medium text-[#526071]">
                        {item.location_city || "Remote / Pan-India"}
                        {item.location_locality
                          ? `, ${item.location_locality}`
                          : ""}{" "}
                        &bull;{" "}
                        {formatExperience(
                          item.min_exp_months,
                          item.max_exp_months
                        )}
                      </p>

                      {/* Compensation Highlight Box */}
                      <div className="mt-3.5 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-2">
                        <p className="tabular-figures text-sm font-extrabold text-[#062463]">
                          {formatCompensation(item)}
                        </p>
                      </div>

                      {/* Role Summary */}
                      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-[#526071]">
                        {item.description}
                      </p>

                      {/* Solid Skill Tags */}
                      {item.skills_required.length > 0 && (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {item.skills_required.slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#0B192C]"
                            >
                              {skill}
                            </span>
                          ))}
                          {item.skills_required.length > 4 && (
                            <span className="rounded-md border border-[#DCD7C9] bg-[#F3F1EC] px-2 py-1 text-[11px] font-bold text-[#526071]">
                              +{item.skills_required.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Card Footer with Equal Twin Solid Buttons */}
                    <div className="mt-6 border-t border-[#DCD7C9] pt-4">
                      <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-[#526071]">
                        <span className="tabular-figures">
                          {item.openings_count} Opening
                          {item.openings_count === 1 ? "" : "s"}
                        </span>
                        <span className="tabular-figures">
                          {item.applications_count} Applicant
                          {item.applications_count === 1 ? "" : "s"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleViewJobClick(item)}
                          className="h-10 rounded-lg border border-[#062463] bg-[#FFFFFF] px-3 text-xs font-bold text-[#062463] transition-colors hover:bg-[#EEF3FB] cursor-pointer"
                        >
                          View Details
                        </button>

                        {item.has_applied ? (
                          <span className="flex h-10 items-center justify-center rounded-lg border border-[#059669] bg-[#ECFDF5] px-3 text-xs font-bold text-[#065F46]">
                            Applied &#10003;
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApplyClick(item)}
                            className="h-10 rounded-lg bg-[#062463] px-3 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer"
                          >
                            {meta.applyLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Centered 1-by-1 Navigation Bar */}
            {activeSlideCount > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  aria-label="Previous opportunity"
                  disabled={activeIndex <= 0}
                  onClick={() => slideToIndex(activeIndex - 1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] hover:bg-[#062463] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  &larr;
                </button>

                <div className="flex items-center gap-1.5">
                  {listings.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}: ${item.title}`}
                      onClick={() => slideToIndex(idx)}
                      className={`h-2 rounded-sm transition-all cursor-pointer ${
                        idx === activeIndex
                          ? "w-6 bg-[#062463]"
                          : "w-2 bg-[#DCD7C9] hover:bg-[#D99B26]"
                      }`}
                    />
                  ))}
                </div>

                <span className="font-mono text-xs font-bold tabular-nums text-[#526071]">
                  {String(activeIndex + 1).padStart(2, "0")}/
                  {String(activeSlideCount).padStart(2, "0")}
                </span>

                <button
                  type="button"
                  aria-label="Next opportunity"
                  disabled={activeIndex >= activeSlideCount - 1}
                  onClick={() => slideToIndex(activeIndex + 1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] hover:bg-[#062463] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  &rarr;
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FULL JOB DETAIL POPUP MODAL ("View Details" & Inline Application) */}
      {inspectedJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="w24-job-popup-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#031233] bg-opacity-75 p-4"
          onClick={() => setInspectedJob(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Solid Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#DCD7C9] bg-[#FAF9F6] px-6 py-5 sm:px-8">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex h-6 items-center rounded-md border px-2.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      getTypeMeta(inspectedJob.listing_type).badgeStyle
                    }`}
                  >
                    {getTypeMeta(inspectedJob.listing_type).label}
                  </span>
                  <span className="rounded-md border border-[#DCD7C9] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    {inspectedJob.work_mode}
                  </span>
                  {inspectedJob.hybrid_converted_from_id && (
                    <span className="rounded-md border border-[#D99B26] bg-[#FDF8EC] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#9E6B11]">
                      Hybrid Sprint
                    </span>
                  )}
                </div>

                <h3
                  id="w24-job-popup-title"
                  className="mt-2.5 font-heading text-xl font-extrabold text-[#031233] sm:text-2xl"
                >
                  {inspectedJob.title}
                </h3>

                <p className="mt-1 text-xs font-medium text-[#526071]">
                  {inspectedJob.location_city || "Remote / Pan-India"}
                  {inspectedJob.location_locality
                    ? `, ${inspectedJob.location_locality}`
                    : ""}{" "}
                  &bull;{" "}
                  {formatExperience(
                    inspectedJob.min_exp_months,
                    inspectedJob.max_exp_months
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setInspectedJob(null)}
                aria-label="Close job details"
                className="shrink-0 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] hover:bg-[#062463] hover:text-[#FFFFFF] cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Compensation
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-extrabold text-[#062463]">
                    {formatCompensation(inspectedJob)}
                  </p>
                </div>

                <div className="rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Openings &amp; Activity
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-bold text-[#031233]">
                    {inspectedJob.openings_count} Open &bull;{" "}
                    {inspectedJob.applications_count} Applied
                  </p>
                </div>

                <div className="col-span-2 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 sm:col-span-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Max Notice Period
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-bold text-[#031233]">
                    {inspectedJob.notice_period_max_days !== null
                      ? `${inspectedJob.notice_period_max_days} Days`
                      : "Flexible"}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-[#526071]">
                  Role Overview &amp; Scope
                </h4>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#0B192C]">
                  {inspectedJob.description}
                </p>
              </div>

              {inspectedJob.skills_required.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-[#526071]">
                    Required Skills
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {inspectedJob.skills_required.map((sk) => (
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

              {inspectedJob.listing_type === "FREELANCE_GIG" &&
                Object.keys(inspectedJob.gig_packages || {}).length > 0 && (
                  <div className="mt-6">
                    <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-[#526071]">
                      Available Service Tiers
                    </h4>
                    <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {(["BASIC", "STANDARD", "PREMIUM"] as const).map(
                        (tier) => {
                          const pkg = inspectedJob.gig_packages?.[tier];
                          if (!pkg) return null;
                          return (
                            <div
                              key={tier}
                              className="rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5"
                            >
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
                                {tier} &bull; {pkg.title}
                              </p>
                              <p className="tabular-figures mt-1 text-base font-extrabold text-[#031233]">
                                ₹{pkg.price_inr.toLocaleString("en-IN")}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium text-[#526071]">
                                {pkg.delivery_days} days &bull; {pkg.revisions}{" "}
                                revisions
                              </p>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

              {submitFeedback && (
                <div
                  role="alert"
                  className={`mt-6 rounded-lg border px-4 py-3 text-xs font-bold ${
                    submitFeedback.ok
                      ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                      : "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
                  }`}
                >
                  {submitFeedback.msg}
                </div>
              )}

              {showApplyFormInModal &&
                isAuthenticated &&
                !inspectedJob.has_applied && (
                  <form
                    onSubmit={handleSubmitProposal}
                    className="mt-6 space-y-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-5"
                  >
                    <h4 className="font-heading text-sm font-bold text-[#031233]">
                      {inspectedJob.listing_type === "FREELANCE_PROJECT"
                        ? "Submit Your Project Bid"
                        : inspectedJob.listing_type === "FREELANCE_GIG"
                          ? "Select Package & Place Order"
                          : "Complete Your Application"}
                    </h4>

                    {inspectedJob.listing_type === "FREELANCE_PROJECT" && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#0B192C]">
                            Proposed Bid (INR)*
                          </label>
                          <input
                            type="number"
                            required
                            min={100}
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            className="tabular-figures h-10 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 text-base sm:text-sm font-bold focus:border-[#062463] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#0B192C]">
                            Estimated Delivery (Days)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={estimatedDays}
                            onChange={(e) => setEstimatedDays(e.target.value)}
                            className="tabular-figures h-10 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 text-base sm:text-sm font-bold focus:border-[#062463] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {inspectedJob.listing_type === "FREELANCE_GIG" && (
                      <div className="grid grid-cols-3 gap-2">
                        {(["BASIC", "STANDARD", "PREMIUM"] as const).map(
                          (tier) => {
                            const pkg = inspectedJob.gig_packages?.[tier];
                            if (!pkg) return null;
                            return (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => setSelectedTier(tier)}
                                className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                                  selectedTier === tier
                                    ? "border-[#062463] bg-[#EEF3FB]"
                                    : "border-[#DCD7C9] bg-[#FFFFFF]"
                                }`}
                              >
                                <p className="text-[10px] font-extrabold text-[#9E6B11]">
                                  {tier}
                                </p>
                                <p className="tabular-figures text-xs font-extrabold text-[#031233]">
                                  ₹{pkg.price_inr.toLocaleString("en-IN")}
                                </p>
                              </button>
                            );
                          }
                        )}
                      </div>
                    )}

                    {inspectedJob.screening_questions.map((q) => (
                      <div key={q.id}>
                        <label className="mb-1 block text-xs font-bold text-[#0B192C]">
                          {q.question}
                          {q.required ? "*" : ""}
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
                          className="h-10 w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 text-base sm:text-sm focus:border-[#062463] focus:outline-none"
                        />
                      </div>
                    ))}

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#0B192C]">
                        Cover Note / Pitch (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value)}
                        placeholder="Highlight relevant experience, notice period, or deliverables..."
                        className="w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] p-3 text-base sm:text-sm focus:border-[#062463] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowApplyFormInModal(false)}
                        className="h-10 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-4 text-xs font-bold text-[#526071] hover:border-[#031233] hover:text-[#031233] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="h-10 rounded-lg bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:bg-[#94A3B8] cursor-pointer"
                      >
                        {isSubmitting ? "Submitting..." : "Confirm & Submit"}
                      </button>
                    </div>
                  </form>
                )}
            </div>

            {/* Solid Sticky Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-[#DCD7C9] bg-[#FAF9F6] px-6 py-4 sm:px-8">
              <span className="text-[11px] font-semibold text-[#526071]">
                {isLoadingDetail
                  ? "Refreshing live listing stats..."
                  : `${inspectedJob.views_count} views`}
              </span>

              {inspectedJob.has_applied ? (
                <span className="inline-flex h-10 items-center rounded-lg border border-[#059669] bg-[#ECFDF5] px-5 text-xs font-bold text-[#065F46]">
                  Application Submitted &#10003;
                </span>
              ) : !showApplyFormInModal ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) {
                      const target = inspectedJob;
                      setInspectedJob(null);
                      setPendingActionJob(target);
                      setPendingIntent("APPLY");
                      setAuthModalOpen(true);
                      return;
                    }
                    setShowApplyFormInModal(true);
                  }}
                  className="h-10 rounded-lg bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer"
                >
                  {isAuthenticated
                    ? getTypeMeta(inspectedJob.listing_type).applyLabel
                    : "Sign In to Apply"}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Single-Column Solid QuickAuthModal */}
      <QuickAuthModal
        isOpen={authModalOpen}
        listingTitle={pendingActionJob?.title}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingActionJob(null);
        }}
        onAuthenticated={handleAuthCompleted}
      />
    </section>
  );
}