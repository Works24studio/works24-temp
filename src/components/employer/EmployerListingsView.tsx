"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreateListingModal } from "@/components/employer/CreateListingModal";
import { HybridConvertModal } from "@/components/employer/HybridConvertModal";
import {
  formatListingCompensation,
  getListingTypeMeta,
} from "@/components/jobs/JobDetailModal";
import { ApiError } from "@/lib/api/client";
import { listingsApi } from "@/lib/api/listings";
import { organizationsApi } from "@/lib/api/organizations";
import type { ListingResponse, ListingStatusEnum } from "@/types/listings";
import type { OrganizationDetailResponse } from "@/types/organizations";

type StatusTab = "ALL" | "ACTIVE" | "DRAFT" | "PAUSED" | "CLOSED";

export function EmployerListingsView() {
  const router = useRouter();

  const [org, setOrg] = useState<OrganizationDetailResponse | null>(null);
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<StatusTab>("ALL");
  const [composerOpen, setComposerOpen] = useState(false);
  const [hybridTarget, setHybridTarget] = useState<ListingResponse | null>(
    null
  );
  const [updatingListingId, setUpdatingListingId] = useState<string | null>(
    null
  );

  const loadEmployerRequisitions = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const orgs = await organizationsApi.listMine();
      const activeMembership = orgs.find((o) => o.status === "ACTIVE");
      if (!activeMembership) {
        router.replace("/onboarding/employer");
        return;
      }

      const [detail, activeFeed] = await Promise.all([
        organizationsApi.getDetail(activeMembership.org.id),
        listingsApi.search({ limit: 50, offset: 0 }),
      ]);

      setOrg(detail);

      // Filter listings belonging to this organization
      const orgListings = activeFeed.filter(
        (item) => item.org_id === detail.id
      );

      // Merge any locally created drafts/paused items not returned by public ACTIVE search
      setListings((prev) => {
        const mergedMap = new Map<string, ListingResponse>();
        for (const existing of prev) {
          if (existing.org_id === detail.id) {
            mergedMap.set(existing.id, existing);
          }
        }
        for (const fresh of orgListings) {
          mergedMap.set(fresh.id, fresh);
        }
        return Array.from(mergedMap.values()).sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to load your company requisitions."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadEmployerRequisitions();
  }, [loadEmployerRequisitions]);

  const handleListingCreated = (created: ListingResponse) => {
    setListings((prev) => [created, ...prev]);
    setBannerMessage(
      created.status === "ACTIVE"
        ? `"${created.title}" is now live on the Works24 job board.`
        : `"${created.title}" saved as a draft.`
    );
  };

  const handleStatusChange = async (
    listing: ListingResponse,
    nextStatus: Extract<
      ListingStatusEnum,
      "DRAFT" | "ACTIVE" | "PAUSED" | "CLOSED"
    >
  ) => {
    setErrorMessage(null);
    setBannerMessage(null);
    setUpdatingListingId(listing.id);

    try {
      const updated = await listingsApi.update(listing.id, {
        status: nextStatus,
      });
      setListings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setBannerMessage(`Updated "${updated.title}" to ${nextStatus}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to update listing status."
      );
    } finally {
      setUpdatingListingId(null);
    }
  };

  const filteredListings = useMemo(() => {
    if (activeTab === "ALL") return listings;
    return listings.filter((item) => item.status === activeTab);
  }, [listings, activeTab]);

  const metrics = useMemo(() => {
    const activeCount = listings.filter((l) => l.status === "ACTIVE").length;
    const totalApplicants = listings.reduce(
      (sum, l) => sum + (l.applications_count || 0),
      0
    );
    const totalViews = listings.reduce(
      (sum, l) => sum + (l.views_count || 0),
      0
    );
    return {
      total: listings.length,
      activeCount,
      totalApplicants,
      totalViews,
    };
  }, [listings]);

  if (isLoading && !org) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
        <div className="h-48 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!org) return null;

  const isOrgVerified = org.verification_status === "VERIFIED";
  const canManageJobs =
    org.my_role === "ORG_OWNER" ||
    org.my_role === "HIRING_MANAGER" ||
    org.my_role === "RECRUITER";

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#526071]">
            <Link
              href="/organizations"
              className="text-[#062463] hover:underline"
            >
              &larr; Company Workspace
            </Link>
            <span>&bull;</span>
            <span className="text-[#9E6B11]">
              {org.brand_name || org.legal_name}
            </span>
          </div>
          <h1 className="mt-1.5 font-heading text-xl font-extrabold text-[#031233] sm:text-2xl">
            Jobs &amp; Freelance Sprints
          </h1>
          <p className="mt-1 text-xs font-medium text-[#526071]">
            Post new roles, track applicant pipelines in Kanban ATS, or convert
            urgent roles into freelance sprints.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadEmployerRequisitions()}
            className="h-10 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
          >
            Refresh
          </button>

          {canManageJobs && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="h-10 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
            >
              + Post New Job / Sprint
            </button>
          )}
        </div>
      </header>

      {/* Unverified Organization Warning */}
      {!isOrgVerified && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#D99B26] bg-[#FDF8EC] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs font-medium text-[#78350F]">
            <strong>Company Verification Pending:</strong> You can draft job
            listings now, and publish them live as soon as your GSTIN/CIN is
            verified.
          </p>
          <Link
            href="/organizations"
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF]"
          >
            Check Verification Status
          </Link>
        </div>
      )}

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

      {/* 4 Equal-Height KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Total Requisitions
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#031233]">
            {metrics.total}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Live &amp; Active
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#065F46]">
            {metrics.activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Total Applicants
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#062463]">
            {metrics.totalApplicants}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Total Job Views
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#9E6B11]">
            {metrics.totalViews}
          </p>
        </div>
      </section>

      {/* Status Filter Tabs */}
      <nav className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {(["ALL", "ACTIVE", "DRAFT", "PAUSED", "CLOSED"] as StatusTab[]).map(
          (tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`h-9 shrink-0 rounded-full border px-4 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                    : "border-[#DCD7C9] bg-[#FFFFFF] text-[#0B192C] hover:border-[#062463]"
                }`}
              >
                {tab === "ALL"
                  ? `All (${listings.length})`
                  : `${tab} (${listings.filter((l) => l.status === tab).length})`}
              </button>
            );
          }
        )}
      </nav>

      {/* Requisitions List */}
      {filteredListings.length === 0 ? (
        <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-10 text-center">
          <h2 className="font-heading text-lg font-extrabold text-[#031233]">
            No job requisitions found
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#526071]">
            Create your first full-time job or freelance sprint to start
            receiving applications from verified candidates.
          </p>
          {canManageJobs && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-5 h-10 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] cursor-pointer"
            >
              + Post First Job / Sprint
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredListings.map((job) => {
            const typeMeta = getListingTypeMeta(job.listing_type);
            const isBusy = updatingListingId === job.id;

            return (
              <article
                key={job.id}
                className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  {/* Left Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.label}
                      </span>

                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          job.status === "ACTIVE"
                            ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                            : job.status === "DRAFT"
                              ? "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
                              : "border-[#DCD7C9] bg-[#FAF9F6] text-[#526071]"
                        }`}
                      >
                        {job.status}
                      </span>

                      {job.hybrid_converted_from_id && (
                        <span className="rounded border border-[#062463] bg-[#EEF3FB] px-2 py-0.5 text-[10px] font-bold text-[#062463]">
                          Hybrid Sprint
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2 font-heading text-lg font-extrabold text-[#031233]">
                      {job.title}
                    </h2>

                    <p className="mt-1 text-xs font-medium text-[#526071]">
                      {job.location_city || "Pan-India / Remote"} &bull;{" "}
                      <span className="font-semibold text-[#0B192C]">
                        {job.work_mode}
                      </span>{" "}
                      &bull;{" "}
                      <span className="font-bold text-[#062463]">
                        {formatListingCompensation(job)}
                      </span>{" "}
                      &bull; {job.openings_count}{" "}
                      {job.openings_count === 1 ? "opening" : "openings"}
                    </p>

                    {job.skills_required.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {job.skills_required.slice(0, 6).map((sk) => (
                          <span
                            key={sk}
                            className="rounded border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-bold text-[#031233]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Stats + Actions */}
                  <div className="flex flex-col justify-between gap-3 border-t border-[#DCD7C9] pt-3.5 lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="flex items-center gap-4 text-xs">
                      <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 py-2 text-center">
                        <p className="tabular-figures font-mono text-base font-extrabold text-[#062463]">
                          {job.applications_count}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-[#526071]">
                          Applicants
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 py-2 text-center">
                        <p className="tabular-figures font-mono text-base font-extrabold text-[#031233]">
                          {job.views_count}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-[#526071]">
                          Views
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/employer/ats/${job.id}`}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
                      >
                        Open Kanban ATS ({job.applications_count})
                      </Link>

                      {canManageJobs && job.listing_type === "FULL_TIME" && (
                        <button
                          type="button"
                          onClick={() => setHybridTarget(job)}
                          className="h-9 rounded-lg border border-[#D99B26] bg-[#FDF8EC] px-3.5 text-xs font-bold text-[#9E6B11] hover:bg-[#D99B26] hover:text-[#031233] cursor-pointer"
                        >
                          Convert to Sprint
                        </button>
                      )}

                      {canManageJobs && job.status === "DRAFT" && isOrgVerified && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(job, "ACTIVE")}
                          className="h-9 rounded-lg border border-[#059669] bg-[#ECFDF5] px-3.5 text-xs font-bold text-[#065F46] cursor-pointer"
                        >
                          Publish Live
                        </button>
                      )}

                      {canManageJobs && job.status === "ACTIVE" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(job, "PAUSED")}
                          className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-xs font-bold text-[#031233] cursor-pointer"
                        >
                          Pause
                        </button>
                      )}

                      {canManageJobs && job.status === "PAUSED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(job, "ACTIVE")}
                          className="h-9 rounded-lg border border-[#062463] bg-[#FFFFFF] px-3 text-xs font-bold text-[#062463] cursor-pointer"
                        >
                          Resume
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Post New Job / Sprint Modal */}
      <CreateListingModal
        orgId={org.id}
        isOrgVerified={isOrgVerified}
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreated={handleListingCreated}
      />

      {/* 1-Click Hybrid Conversion Modal */}
      <HybridConvertModal
        sourceListing={hybridTarget}
        isOrgVerified={isOrgVerified}
        isOpen={Boolean(hybridTarget)}
        onClose={() => setHybridTarget(null)}
        onConverted={(sprint) => {
          setListings((prev) => [sprint, ...prev]);
          setBannerMessage(
            `Created freelance sprint "${sprint.title}" from your full-time requisition.`
          );
        }}
      />
    </div>
  );
}