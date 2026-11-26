"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ApplicationProgressRail } from "@/components/talent/ApplicationProgressRail";
import {
  JobDetailModal,
  formatListingCompensation,
  getListingTypeMeta,
} from "@/components/jobs/JobDetailModal";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";
import type {
  ApplicationProposalResponse,
  ApplicationStatusEnum,
  ListingResponse,
} from "@/types/listings";

type FilterTabKey =
  | "ALL"
  | "APPLIED"
  | "VIEWED"
  | "SHORTLIST_INTERVIEW"
  | "OFFERED_HIRED"
  | "CLOSED";

const FILTER_TABS: Array<{ key: FilterTabKey; label: string }> = [
  { key: "ALL", label: "All Applications" },
  { key: "APPLIED", label: "Applied" },
  { key: "VIEWED", label: "Viewed by Company" },
  { key: "SHORTLIST_INTERVIEW", label: "Shortlisted & Interview" },
  { key: "OFFERED_HIRED", label: "Offers & Hired" },
  { key: "CLOSED", label: "Closed" },
];

function getStatusPill(status: ApplicationStatusEnum): {
  label: string;
  classes: string;
} {
  switch (status) {
    case "APPLIED":
      return {
        label: "Applied",
        classes: "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233]",
      };
    case "VIEWED":
      return {
        label: "Viewed by Company",
        classes: "border-[#062463] bg-[#EEF3FB] text-[#062463]",
      };
    case "SHORTLISTED":
      return {
        label: "Shortlisted",
        classes: "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]",
      };
    case "INTERVIEW":
      return {
        label: "Interview Stage",
        classes: "border-[#062463] bg-[#062463] text-[#FFFFFF]",
      };
    case "OFFERED":
      return {
        label: "Job Offer Received",
        classes: "border-[#059669] bg-[#ECFDF5] text-[#065F46]",
      };
    case "HIRED":
      return {
        label: "Hired",
        classes: "border-[#059669] bg-[#059669] text-[#FFFFFF]",
      };
    case "REJECTED":
      return {
        label: "Not Selected",
        classes: "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]",
      };
    case "WITHDRAWN":
      return {
        label: "Withdrawn",
        classes: "border-[#DCD7C9] bg-[#F3F1EC] text-[#526071]",
      };
  }
}

export function TalentApplicationsView() {
  const { isAuthenticated } = useAuth();

  const [applications, setApplications] = useState<
    ApplicationProposalResponse[]
  >([]);
  const [listingsMap, setListingsMap] = useState<
    Record<string, ListingResponse>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<FilterTabKey>("ALL");
  const [expandedReceiptIds, setExpandedReceiptIds] = useState<
    Record<string, boolean>
  >({});

  // Shared JobDetailModal for inspecting the original job posting
  const [popupJob, setPopupJob] = useState<ListingResponse | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);

  const hydratedListingIdsRef = useRef<Set<string>>(new Set());

  const loadApplications = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const rows = await listingsApi.getMyApplications();
      setApplications(rows);

      // Batch-fetch unique listing metadata in parallel (1 call per unique listing_id)
      const uniqueIds = Array.from(new Set(rows.map((r) => r.listing_id))).filter(
        (id) => !hydratedListingIdsRef.current.has(id)
      );

      if (uniqueIds.length > 0) {
        uniqueIds.forEach((id) => hydratedListingIdsRef.current.add(id));
        const settled = await Promise.allSettled(
          uniqueIds.map((id) => listingsApi.getDetail(id))
        );

        const nextEntries: Record<string, ListingResponse> = {};
        settled.forEach((res) => {
          if (res.status === "fulfilled") {
            nextEntries[res.value.id] = res.value;
          }
        });

        if (Object.keys(nextEntries).length > 0) {
          setListingsMap((prev) => ({ ...prev, ...nextEntries }));
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to load your applications right now."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const counts = useMemo(() => {
    const applied = applications.filter((a) => a.status === "APPLIED").length;
    const viewed = applications.filter((a) => a.status === "VIEWED").length;
    const shortlistInterview = applications.filter((a) =>
      ["SHORTLISTED", "INTERVIEW"].includes(a.status)
    ).length;
    const offeredHired = applications.filter((a) =>
      ["OFFERED", "HIRED"].includes(a.status)
    ).length;
    const closed = applications.filter((a) =>
      ["REJECTED", "WITHDRAWN"].includes(a.status)
    ).length;

    return {
      ALL: applications.length,
      APPLIED: applied,
      VIEWED: viewed,
      SHORTLIST_INTERVIEW: shortlistInterview,
      OFFERED_HIRED: offeredHired,
      CLOSED: closed,
      inProgressTotal: applied + viewed + shortlistInterview + offeredHired,
      positiveTotal: shortlistInterview + offeredHired,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    switch (activeTab) {
      case "APPLIED":
        return applications.filter((a) => a.status === "APPLIED");
      case "VIEWED":
        return applications.filter((a) => a.status === "VIEWED");
      case "SHORTLIST_INTERVIEW":
        return applications.filter((a) =>
          ["SHORTLISTED", "INTERVIEW"].includes(a.status)
        );
      case "OFFERED_HIRED":
        return applications.filter((a) =>
          ["OFFERED", "HIRED"].includes(a.status)
        );
      case "CLOSED":
        return applications.filter((a) =>
          ["REJECTED", "WITHDRAWN"].includes(a.status)
        );
      default:
        return applications;
    }
  }, [applications, activeTab]);

  const toggleReceipt = (id: string) => {
    setExpandedReceiptIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Top Header Strip */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-[#526071]">
            <Link href="/dashboard" className="text-[#062463] hover:underline">
              &larr; Back to Dashboard
            </Link>
            <span>&bull;</span>
            <span className="text-[#9E6B11]">Application Tracker</span>
          </div>
          <h1 className="mt-1.5 font-heading text-xl font-extrabold text-[#031233] sm:text-2xl">
            My Applications &amp; Interview Status
          </h1>
          <p className="mt-1 text-xs font-medium text-[#526071]">
            See every update in real time—when a company views your resume,
            shortlists your profile, or schedules an interview.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadApplications()}
            disabled={isLoading}
            className="h-10 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? "Refreshing..." : "Refresh Status"}
          </button>
          <Link
            href="/jobs"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
          >
            Browse More Jobs
          </Link>
        </div>
      </header>

      {/* 3 Equal-Height Summary Cards */}
      <section aria-label="Application summary">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="flex min-h-[96px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Total Applied
            </p>
            <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#031233]">
              {isLoading ? "—" : counts.ALL}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#526071]">
              All roles you have applied for
            </p>
          </div>

          <div className="flex min-h-[96px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Active In Pipeline
            </p>
            <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#062463]">
              {isLoading ? "—" : counts.inProgressTotal}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#526071]">
              Currently open &amp; under review
            </p>
          </div>

          <div
            className={`flex min-h-[96px] flex-col justify-between rounded-2xl border bg-[#FFFFFF] p-4 sm:p-5 ${
              counts.positiveTotal > 0
                ? "border-l-4 border-[#D99B26]"
                : "border-[#DCD7C9]"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Shortlists &amp; Offers
            </p>
            <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#9E6B11]">
              {isLoading ? "—" : counts.positiveTotal}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#526071]">
              Moved forward by hiring teams
            </p>
          </div>
        </div>
      </section>

      {/* Stage Filter Tabs (Horizontal Scroll on Mobile) */}
      <nav
        aria-label="Filter applications by stage"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
      >
        {FILTER_TABS.map((tab) => {
          const active = activeTab === tab.key;
          const countVal = counts[tab.key];
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                  : "border-[#DCD7C9] bg-[#FFFFFF] text-[#0B192C] hover:border-[#062463]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                  active
                    ? "bg-[#FFFFFF] text-[#062463]"
                    : "bg-[#FAF9F6] text-[#526071]"
                }`}
              >
                {countVal}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Error State */}
      {!isLoading && errorMessage && (
        <div className="rounded-2xl border border-[#DC2626] bg-[#FFFFFF] p-6 text-center">
          <p className="text-xs font-bold text-[#991B1B]">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadApplications()}
            className="mt-3 h-10 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6"
            >
              <div className="h-4 w-32 rounded bg-[#F3F1EC]" />
              <div className="mt-3 h-5 w-2/3 rounded bg-[#F3F1EC]" />
              <div className="mt-4 h-12 w-full rounded bg-[#F3F1EC]" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !errorMessage && filteredApplications.length === 0 && (
        <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-10 text-center">
          <h2 className="font-heading text-lg font-extrabold text-[#031233]">
            {applications.length === 0
              ? "You haven't applied to any jobs yet"
              : "No applications in this stage"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#526071]">
            {applications.length === 0
              ? "Explore verified full-time jobs, remote roles, and freelance sprints across India and apply in one click."
              : "Switch to 'All Applications' to see your complete application history."}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {applications.length > 0 ? (
              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className="h-10 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
              >
                Show All Applications
              </button>
            ) : (
              <Link
                href="/jobs"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF]"
              >
                Explore Open Jobs
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Applications List */}
      {!isLoading && !errorMessage && filteredApplications.length > 0 && (
        <div className="space-y-4">
          {filteredApplications.map((app) => {
            const listing = listingsMap[app.listing_id];
            const pill = getStatusPill(app.status);
            const typeMeta = listing
              ? getListingTypeMeta(listing.listing_type)
              : null;
            const isReceiptOpen = Boolean(expandedReceiptIds[app.id]);
            const hasAnswers =
              app.screening_answers &&
              Object.keys(app.screening_answers).length > 0;

            return (
              <article
                key={app.id}
                className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6"
              >
                {/* Top Card Header */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {typeMeta && (
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${typeMeta.badgeClass}`}
                        >
                          {typeMeta.label}
                        </span>
                      )}
                      <span
                        className={`inline-flex rounded border px-2.5 py-0.5 text-[11px] font-bold ${pill.classes}`}
                      >
                        {pill.label}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#526071]">
                        #{app.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>

                    <h2 className="mt-2.5 break-words font-heading text-lg font-extrabold text-[#031233]">
                      {listing
                        ? listing.title
                        : `Application #${app.id.slice(0, 8).toUpperCase()}`}
                    </h2>

                    <p className="mt-1 text-xs font-medium text-[#526071]">
                      {listing ? (
                        <>
                          {listing.location_city || "Remote / Pan-India"} &bull;{" "}
                          <span className="font-semibold text-[#0B192C]">
                            {listing.work_mode}
                          </span>{" "}
                          &bull;{" "}
                          <span className="font-bold text-[#062463]">
                            {formatListingCompensation(listing)}
                          </span>
                        </>
                      ) : (
                        "Listing details archived or unavailable"
                      )}
                    </p>
                  </div>

                  {/* Timestamps + View Job Button */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <p className="text-[11px] font-medium text-[#526071]">
                      Applied on{" "}
                      <span className="font-bold text-[#031233]">
                        {new Date(app.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </p>
                    <p className="text-[11px] font-medium text-[#526071]">
                      Last update:{" "}
                      <span className="font-semibold text-[#062463]">
                        {new Date(app.status_updated_at).toLocaleDateString(
                          "en-IN",
                          {
                            day: "2-digit",
                            month: "short",
                          }
                        )}
                      </span>
                    </p>
                  </div>
                </div>

                {/* 6-Step Visual ATS Progress Rail */}
                <div className="mt-4">
                  <ApplicationProgressRail status={app.status} />
                </div>

                {/* Card Action Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#DCD7C9] pt-3.5">
                  <button
                    type="button"
                    onClick={() => toggleReceipt(app.id)}
                    className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] cursor-pointer"
                  >
                    {isReceiptOpen
                      ? "Hide What You Sent ▲"
                      : "View What You Sent ▼"}
                  </button>

                  {listing && (
                    <button
                      type="button"
                      onClick={() => {
                        setPopupJob({ ...listing, has_applied: true });
                        setPopupOpen(true);
                      }}
                      className="h-9 rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] transition-colors hover:bg-[#EEF3FB] cursor-pointer"
                    >
                      View Job Details
                    </button>
                  )}
                </div>

                {/* Expandable Submission Receipt */}
                {isReceiptOpen && (
                  <div className="mt-3.5 space-y-3 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4 text-xs">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                          Submission Type
                        </p>
                        <p className="mt-0.5 font-bold text-[#031233]">
                          {app.proposal_type === "FREELANCE_BID"
                            ? "Freelance Project Bid"
                            : app.proposal_type === "GIG_ORDER"
                              ? `Service Gig (${app.selected_gig_tier || "BASIC"})`
                              : "Direct Job Application"}
                        </p>
                      </div>

                      {app.bid_amount_inr !== null && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                            Proposed Amount
                          </p>
                          <p className="tabular-figures mt-0.5 font-bold text-[#062463]">
                            ₹{app.bid_amount_inr.toLocaleString("en-IN")}
                            {app.estimated_days
                              ? ` • ${app.estimated_days} days`
                              : ""}
                          </p>
                        </div>
                      )}

                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                          Resume Sent
                        </p>
                        {app.snapshot_drive_url ? (
                          <a
                            href={app.snapshot_drive_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-block font-bold text-[#062463] underline"
                          >
                            Open Google Drive Resume &rarr;
                          </a>
                        ) : (
                          <p className="mt-0.5 text-[#526071]">
                            No Drive link attached
                          </p>
                        )}
                      </div>
                    </div>

                    {app.cover_note && (
                      <div className="border-t border-[#DCD7C9] pt-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                          Your Cover Note
                        </p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-[#0B192C]">
                          {app.cover_note}
                        </p>
                      </div>
                    )}

                    {hasAnswers && (
                      <div className="border-t border-[#DCD7C9] pt-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                          Screening Question Answers
                        </p>
                        <ul className="mt-1.5 space-y-1.5">
                          {Object.entries(app.screening_answers).map(
                            ([qId, answer]) => {
                              const questionLabel =
                                listing?.screening_questions.find(
                                  (q) => q.id === qId
                                )?.question || `Question (${qId})`;
                              return (
                                <li
                                  key={qId}
                                  className="rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-2"
                                >
                                  <span className="block font-bold text-[#031233]">
                                    {questionLabel}
                                  </span>
                                  <span className="mt-0.5 block text-[#526071]">
                                    {answer}
                                  </span>
                                </li>
                              );
                            }
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Shared Popup Job Detail Modal */}
      <JobDetailModal
        listing={popupJob}
        isOpen={popupOpen}
        isLoadingDetail={false}
        isAuthenticated={isAuthenticated}
        autoOpenApply={false}
        onConsumeAutoApply={() => {}}
        onRequestAuth={() => {}}
        onAppliedSuccess={() => {}}
        onClose={() => setPopupOpen(false)}
      />
    </div>
  );
}