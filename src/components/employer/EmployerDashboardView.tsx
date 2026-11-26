"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreateListingModal } from "@/components/employer/CreateListingModal";
import {
  formatListingCompensation,
  getListingTypeMeta,
} from "@/components/jobs/JobDetailModal";
import { ApiError } from "@/lib/api/client";
import { listingsApi } from "@/lib/api/listings";
import { organizationsApi } from "@/lib/api/organizations";
import { useAuth } from "@/hooks/useAuth";
import type { ListingResponse } from "@/types/listings";
import type { OrganizationDetailResponse } from "@/types/organizations";

export function EmployerDashboardView() {
  const router = useRouter();
  const { user } = useAuth();

  const [org, setOrg] = useState<OrganizationDetailResponse | null>(null);
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const summaries = await organizationsApi.listMine();
      const activeMembership = summaries.find((s) => s.status === "ACTIVE");

      if (!activeMembership) {
        router.replace("/onboarding/employer");
        return;
      }

      const [detail, allActiveFeed] = await Promise.all([
        organizationsApi.getDetail(activeMembership.org.id),
        listingsApi.search({ limit: 50, offset: 0 }),
      ]);

      setOrg(detail);
      setListings(
        allActiveFeed.filter((item) => item.org_id === detail.id)
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to load employer dashboard."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const kpis = useMemo(() => {
    const activeJobs = listings.filter((l) => l.status === "ACTIVE").length;
    const totalApplicants = listings.reduce(
      (sum, l) => sum + (l.applications_count || 0),
      0
    );
    const totalViews = listings.reduce(
      (sum, l) => sum + (l.views_count || 0),
      0
    );
    return {
      activeJobs,
      totalApplicants,
      totalViews,
    };
  }, [listings]);

  if (isLoading && !org) {
    return (
      <div className="space-y-5">
        <div className="h-32 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!org) return null;

  const isVerified = org.verification_status === "VERIFIED";
  const missingStatutoryIds = !org.gstin && !org.cin;
  const canManageJobs =
    org.my_role === "ORG_OWNER" ||
    org.my_role === "HIRING_MANAGER" ||
    org.my_role === "RECRUITER";

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
        >
          {errorMessage}
        </div>
      )}

      {/* Actionable GSTIN / CIN Verification Prompt (when skipped during onboarding or pending) */}
      {!isVerified && (
        <section className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#D99B26] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="min-w-0">
            <span className="inline-block rounded border border-[#D99B26] bg-[#FDF8EC] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
              {missingStatutoryIds
                ? "ACTION REQUIRED • VERIFY BUSINESS"
                : `VERIFICATION STATUS: ${org.verification_status}`}
            </span>
            <h2 className="mt-2 font-heading text-base font-extrabold text-[#031233] sm:text-lg">
              {missingStatutoryIds
                ? "Add your GSTIN or MCA CIN to unlock live job publishing"
                : org.verification_status === "REJECTED"
                  ? "Update your GSTIN / CIN to complete company verification"
                  : "Your company verification is under compliance review"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#526071]">
              {missingStatutoryIds
                ? "You skipped statutory details during setup. Add your 15-digit GSTIN or 21-digit CIN now so our compliance team can verify your workspace."
                : org.verification_notes ||
                  "Once approved, your job postings go live immediately and you can unlock candidate contact details."}
            </p>
          </div>

          <Link
            href="/organizations?verify=1"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
          >
            {missingStatutoryIds ? "Add GSTIN / CIN Now" : "Manage Verification"}
          </Link>
        </section>
      )}

      {/* Executive Welcome Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#526071]">
            Welcome back,{" "}
            <span className="text-[#031233]">{user?.full_name}</span> &bull;{" "}
            <span className="font-mono text-[#062463]">@{org.domain}</span>
          </p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-[#031233] sm:text-3xl">
            {org.brand_name || org.legal_name}
          </h1>
          <p className="mt-1 text-xs font-medium text-[#526071]">
            {org.headquarters_city || "India"}
            {org.industry ? ` • ${org.industry}` : ""}
            {org.company_size ? ` • ${org.company_size} employees` : ""}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard()}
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

      {/* 4 Corporate KPI Cards */}
      <section aria-label="Hiring overview KPIs">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="flex min-h-[104px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Live Requisitions
            </p>
            <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#031233] sm:text-3xl">
              {kpis.activeJobs}
            </p>
            <Link
              href="/employer/jobs"
              className="mt-1 text-[11px] font-bold text-[#062463] hover:underline"
            >
              Manage all jobs &rarr;
            </Link>
          </div>

          <div className="flex min-h-[104px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Total Applicants
            </p>
            <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#062463] sm:text-3xl">
              {kpis.totalApplicants}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#526071]">
              Across active requisitions
            </p>
          </div>

          <div className="flex min-h-[104px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Team Seats Used
            </p>
            <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#031233] sm:text-3xl">
              {org.active_seats_used}
              <span className="text-base font-bold text-[#526071]">
                /{org.max_seats}
              </span>
            </p>
            <Link
              href="/organizations"
              className="mt-1 text-[11px] font-bold text-[#062463] hover:underline"
            >
              Invite teammates &rarr;
            </Link>
          </div>

          <div
            className={`flex min-h-[104px] flex-col justify-between rounded-2xl border bg-[#FFFFFF] p-4 sm:p-5 ${
              isVerified
                ? "border-[#DCD7C9]"
                : "border-l-4 border-[#D99B26]"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
              Account Status
            </p>
            <p
              className={`mt-1 font-heading text-xl font-extrabold ${
                isVerified ? "text-[#065F46]" : "text-[#9E6B11]"
              }`}
            >
              {isVerified ? "Verified ✓" : org.verification_status}
            </p>
            <Link
              href="/organizations?verify=1"
              className="mt-1 text-[11px] font-bold text-[#062463] hover:underline"
            >
              {isVerified ? "View tax details" : "Complete verification"} &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 2-Column Actionable Command Center */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left 7 Cols: Active Hiring Pipelines */}
        <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7 lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-[#DCD7C9] pb-4">
            <div>
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Active Hiring Pipelines
              </h2>
              <p className="mt-0.5 text-xs text-[#526071]">
                Jump directly into any job&apos;s Kanban ATS board to review
                candidates.
              </p>
            </div>
            <Link
              href="/employer/jobs"
              className="text-xs font-bold text-[#062463] hover:underline"
            >
              All Jobs &rarr;
            </Link>
          </div>

          {listings.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-extrabold text-[#031233]">
                No live job listings yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-[#526071]">
                Create a job or freelance sprint now—if your GSTIN/CIN is
                pending, you can save drafts and publish right after approval.
              </p>
              {canManageJobs && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="mt-4 h-10 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                >
                  + Create Your First Listing
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#DCD7C9]">
              {listings.slice(0, 5).map((job) => {
                const typeMeta = getListingTypeMeta(job.listing_type);
                return (
                  <div
                    key={job.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${typeMeta.badgeClass}`}
                        >
                          {typeMeta.label}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#062463]">
                          {job.applications_count} applicants
                        </span>
                      </div>

                      <h3 className="mt-1.5 truncate font-heading text-sm font-extrabold text-[#031233]">
                        {job.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#526071]">
                        {job.location_city || "Remote"} &bull;{" "}
                        {formatListingCompensation(job)}
                      </p>
                    </div>

                    <Link
                      href={`/employer/ats/${job.id}`}
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
                    >
                      Open ATS Board &rarr;
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 5 Cols: Quick Actions & Team Snapshot */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Quick Recruiter Actions */}
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6">
            <h2 className="font-heading text-base font-extrabold text-[#031233]">
              Quick Actions
            </h2>
            <div className="mt-3.5 space-y-2.5">
              {canManageJobs && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="flex h-11 w-full items-center justify-between rounded-xl bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
                >
                  <span>Post a Full-Time Job or Freelance Sprint</span>
                  <span>&rarr;</span>
                </button>
              )}

              <Link
                href="/employer/talent-search"
                className="flex h-11 w-full items-center justify-between rounded-xl border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB]"
              >
                <span>Search Candidate Database (Resdex)</span>
                <span>&rarr;</span>
              </Link>

              <Link
                href="/organizations?verify=1"
                className="flex h-11 w-full items-center justify-between rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#031233] hover:border-[#062463]"
              >
                <span>Update GSTIN / CIN &amp; Company Profile</span>
                <span>&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Team Seats Snapshot */}
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-extrabold text-[#031233]">
                Workspace Team ({org.members.length})
              </h2>
              <Link
                href="/organizations"
                className="text-xs font-bold text-[#062463] hover:underline"
              >
                Manage Seats &rarr;
              </Link>
            </div>

            <div className="mt-3.5 divide-y divide-[#DCD7C9]">
              {org.members.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-xs"
                >
                  <span className="truncate font-bold text-[#031233]">
                    {m.invited_email}
                  </span>
                  <span className="shrink-0 rounded bg-[#FAF9F6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#062463]">
                    {m.role.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Quick Post Modal */}
      <CreateListingModal
        orgId={org.id}
        isOrgVerified={isVerified}
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreated={() => {
          void loadDashboard();
        }}
      />
    </div>
  );
}