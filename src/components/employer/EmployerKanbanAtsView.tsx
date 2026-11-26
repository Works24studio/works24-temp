"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ApplicantReviewDrawer } from "@/components/employer/ApplicantReviewDrawer";
import {
  formatListingCompensation,
  getListingTypeMeta,
} from "@/components/jobs/JobDetailModal";
import { ApiError } from "@/lib/api/client";
import { listingsApi } from "@/lib/api/listings";
import { talentApi } from "@/lib/api/talent";
import type {
  ApplicationProposalResponse,
  ApplicationStatusEnum,
  ListingResponse,
} from "@/types/listings";
import type { TalentMaskedPreviewResponse } from "@/types/talent";

interface EmployerKanbanAtsViewProps {
  listingId: string;
}

const KANBAN_COLUMNS: Array<{
  stage: ApplicationStatusEnum;
  title: string;
  accentClass: string;
}> = [
  { stage: "APPLIED", title: "Applied", accentClass: "border-t-[#526071]" },
  { stage: "VIEWED", title: "Viewed", accentClass: "border-t-[#062463]" },
  {
    stage: "SHORTLISTED",
    title: "Shortlisted",
    accentClass: "border-t-[#D99B26]",
  },
  { stage: "INTERVIEW", title: "Interview", accentClass: "border-t-[#062463]" },
  { stage: "OFFERED", title: "Offered", accentClass: "border-t-[#059669]" },
  { stage: "HIRED", title: "Hired", accentClass: "border-t-[#059669]" },
];

const NEXT_STAGE_MAP: Partial<
  Record<ApplicationStatusEnum, ApplicationStatusEnum>
> = {
  APPLIED: "VIEWED",
  VIEWED: "SHORTLISTED",
  SHORTLISTED: "INTERVIEW",
  INTERVIEW: "OFFERED",
  OFFERED: "HIRED",
};

export function EmployerKanbanAtsView({
  listingId,
}: EmployerKanbanAtsViewProps) {
  const [listing, setListing] = useState<ListingResponse | null>(null);
  const [applicants, setApplicants] = useState<ApplicationProposalResponse[]>(
    []
  );
  const [previewsMap, setPreviewsMap] = useState<
    Record<string, TalentMaskedPreviewResponse>
  >({});

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Mobile stage switcher + rejected toggle
  const [mobileStage, setMobileStage] =
    useState<ApplicationStatusEnum>("APPLIED");
  const [showRejected, setShowRejected] = useState(false);

  // Slide-over drawer state
  const [selectedApplicant, setSelectedApplicant] =
    useState<ApplicationProposalResponse | null>(null);
  const [quickMovingId, setQuickMovingId] = useState<string | null>(null);

  const hydratedTalentIdsRef = useRef<Set<string>>(new Set());

  const loadBoard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [listingDetail, applicantRows] = await Promise.all([
        listingsApi.getDetail(listingId),
        listingsApi.listApplicants(listingId),
      ]);

      setListing(listingDetail);
      setApplicants(applicantRows);

      // Batch-fetch unique candidate previews in parallel
      const uniqueTalentIds = Array.from(
        new Set(applicantRows.map((a) => a.talent_user_id))
      ).filter((id) => !hydratedTalentIdsRef.current.has(id));

      if (uniqueTalentIds.length > 0) {
        uniqueTalentIds.forEach((id) => hydratedTalentIdsRef.current.add(id));
        const settled = await Promise.allSettled(
          uniqueTalentIds.map((id) => talentApi.getPreview(id))
        );

        const nextPreviews: Record<string, TalentMaskedPreviewResponse> = {};
        settled.forEach((res) => {
          if (res.status === "fulfilled") {
            nextPreviews[res.value.user_id] = res.value;
          }
        });

        if (Object.keys(nextPreviews).length > 0) {
          setPreviewsMap((prev) => ({ ...prev, ...nextPreviews }));
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to load the applicant pipeline for this job."
      );
    } finally {
      setIsLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const handleQuickAdvance = async (
    e: React.MouseEvent,
    app: ApplicationProposalResponse,
    targetStage: ApplicationStatusEnum
  ) => {
    e.stopPropagation();
    setErrorMessage(null);
    setQuickMovingId(app.id);

    try {
      const updated = await listingsApi.updateApplicantStage(
        listingId,
        app.id,
        {
          status: targetStage,
          employer_notes: app.employer_notes,
        }
      );
      setApplicants((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setBannerMessage(`Moved candidate to ${targetStage}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Could not advance candidate stage."
      );
    } finally {
      setQuickMovingId(null);
    }
  };

  const groupedByStage = useMemo(() => {
    const map: Record<ApplicationStatusEnum, ApplicationProposalResponse[]> = {
      APPLIED: [],
      VIEWED: [],
      SHORTLISTED: [],
      INTERVIEW: [],
      OFFERED: [],
      HIRED: [],
      REJECTED: [],
      WITHDRAWN: [],
    };
    for (const app of applicants) {
      if (map[app.status]) {
        map[app.status].push(app);
      }
    }
    return map;
  }, [applicants]);

  if (isLoading && !listing) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
        <div className="h-72 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center">
        <p className="text-sm font-bold text-[#991B1B]">
          {errorMessage || "Job requisition not found."}
        </p>
        <Link
          href="/employer/jobs"
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF]"
        >
          &larr; Back to Jobs
        </Link>
      </div>
    );
  }

  const typeMeta = getListingTypeMeta(listing.listing_type);
  const rejectedList = groupedByStage.REJECTED;

  const renderApplicantCard = (app: ApplicationProposalResponse) => {
    const preview = previewsMap[app.talent_user_id];
    const nextStage = NEXT_STAGE_MAP[app.status];
    const isMoving = quickMovingId === app.id;
    const expYears = preview ? Math.floor(preview.total_exp_months / 12) : null;

    return (
      <div
        key={app.id}
        role="button"
        tabIndex={0}
        onClick={() => setSelectedApplicant(app)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSelectedApplicant(app);
          }
        }}
        className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-3.5 text-left transition-colors hover:border-[#062463] cursor-pointer"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-heading text-xs font-extrabold text-[#031233]">
            {preview?.display_name ||
              `Candidate #${app.talent_user_id.slice(0, 6).toUpperCase()}`}
          </p>
          {app.snapshot_drive_url && (
            <span className="shrink-0 rounded border border-[#059669] bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-extrabold text-[#065F46]">
              CV
            </span>
          )}
        </div>

        <p className="mt-1 line-clamp-1 text-[11px] font-medium text-[#526071]">
          {preview?.headline || "Review application details"}
        </p>

        <p className="mt-1.5 text-[10px] font-semibold text-[#0B192C]">
          {preview?.current_city || "India"}
          {expYears !== null ? ` • ${expYears}y exp` : ""}
          {app.bid_amount_inr !== null
            ? ` • ₹${app.bid_amount_inr.toLocaleString("en-IN")}`
            : ""}
        </p>

        {app.employer_notes && (
          <p className="mt-2 line-clamp-1 rounded bg-[#FAF9F6] px-2 py-1 text-[10px] font-medium text-[#526071]">
            Note: {app.employer_notes}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#DCD7C9] pt-2.5">
          <span className="text-[10px] font-bold text-[#062463] underline">
            Review
          </span>

          {nextStage && (
            <button
              type="button"
              disabled={isMoving}
              onClick={(e) => void handleQuickAdvance(e, app, nextStage)}
              className="h-7 rounded-md bg-[#062463] px-2.5 text-[10px] font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-50 cursor-pointer"
            >
              {isMoving
                ? "..."
                : `Move to ${nextStage.charAt(0) + nextStage.slice(1).toLowerCase()} →`}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Requisition Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#526071]">
            <Link
              href="/employer/jobs"
              className="text-[#062463] hover:underline"
            >
              &larr; All Requisitions
            </Link>
            <span>&bull;</span>
            <span
              className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${typeMeta.badgeClass}`}
            >
              {typeMeta.label}
            </span>
          </div>

          <h1 className="mt-1.5 font-heading text-xl font-extrabold text-[#031233] sm:text-2xl">
            {listing.title}
          </h1>

          <p className="mt-1 text-xs font-medium text-[#526071]">
            {listing.location_city || "Remote / Pan-India"} &bull;{" "}
            {listing.work_mode} &bull;{" "}
            <span className="font-bold text-[#062463]">
              {formatListingCompensation(listing)}
            </span>{" "}
            &bull;{" "}
            <span className="font-bold text-[#031233]">
              {applicants.length} Total Applicants
            </span>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {rejectedList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowRejected((prev) => !prev)}
              className="h-10 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#526071] hover:border-[#062463] cursor-pointer"
            >
              {showRejected
                ? "Hide Not Selected"
                : `Not Selected (${rejectedList.length})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadBoard()}
            className="h-10 rounded-xl bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
          >
            Refresh Board
          </button>
        </div>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
        >
          {errorMessage}
        </div>
      )}

      {bannerMessage && (
        <div
          role="status"
          className="rounded-xl border border-[#059669] bg-[#ECFDF5] px-4 py-3 text-xs font-bold text-[#065F46]"
        >
          {bannerMessage}
        </div>
      )}

      {/* Mobile Stage Tabs (< lg) */}
      <nav
        aria-label="Select hiring stage on mobile"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
      >
        {KANBAN_COLUMNS.map((col) => {
          const active = mobileStage === col.stage;
          const count = groupedByStage[col.stage].length;
          return (
            <button
              key={col.stage}
              type="button"
              onClick={() => setMobileStage(col.stage)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold cursor-pointer ${
                active
                  ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                  : "border-[#DCD7C9] bg-[#FFFFFF] text-[#031233]"
              }`}
            >
              <span>{col.title}</span>
              <span className="font-mono text-[10px]">({count})</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Single-Column View (< lg) */}
      <div className="space-y-3 lg:hidden">
        {groupedByStage[mobileStage].length === 0 ? (
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center text-xs font-medium text-[#526071]">
            No candidates in{" "}
            {KANBAN_COLUMNS.find((c) => c.stage === mobileStage)?.title} stage.
          </div>
        ) : (
          groupedByStage[mobileStage].map((app) => renderApplicantCard(app))
        )}
      </div>

      {/* Desktop 6-Column Horizontal Kanban Board (>= lg) */}
      <div className="hidden gap-3.5 overflow-x-auto pb-2 lg:grid lg:grid-cols-6">
        {KANBAN_COLUMNS.map((col) => {
          const items = groupedByStage[col.stage];
          return (
            <section
              key={col.stage}
              className={`flex min-h-[460px] flex-col rounded-2xl border border-t-4 border-[#DCD7C9] bg-[#FAF9F6] p-3 ${col.accentClass}`}
            >
              <header className="mb-3 flex items-center justify-between px-1">
                <h2 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#031233]">
                  {col.title}
                </h2>
                <span className="rounded-full border border-[#DCD7C9] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#062463]">
                  {items.length}
                </span>
              </header>

              <div className="flex-1 space-y-2.5">
                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#DCD7C9] px-3 py-8 text-center text-[11px] font-medium text-[#526071]">
                    No candidates
                  </div>
                ) : (
                  items.map((app) => renderApplicantCard(app))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Collapsible Not Selected / Rejected Tray */}
      {showRejected && rejectedList.length > 0 && (
        <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5">
          <h2 className="font-heading text-sm font-extrabold text-[#991B1B]">
            Not Selected ({rejectedList.length})
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {rejectedList.map((app) => renderApplicantCard(app))}
          </div>
        </section>
      )}

      {/* Slide-Over Candidate Inspector & Stage Transition Drawer */}
      <ApplicantReviewDrawer
        listingId={listingId}
        screeningQuestions={listing.screening_questions || []}
        applicant={selectedApplicant}
        candidatePreview={
          selectedApplicant
            ? previewsMap[selectedApplicant.talent_user_id] || null
            : null
        }
        isOpen={Boolean(selectedApplicant)}
        onClose={() => setSelectedApplicant(null)}
        onUpdated={(updated) => {
          setApplicants((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
          setBannerMessage(`Updated candidate stage to ${updated.status}.`);
        }}
      />
    </div>
  );
}