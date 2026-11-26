"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DashboardSidebar } from "@/components/talent/DashboardSidebar";
import { DashboardKpiGrid } from "@/components/talent/DashboardKpiGrid";
import { FreelanceComingSoonModal } from "@/components/talent/FreelanceComingSoonModal";
import {
  JobDetailModal,
  formatListingCompensation,
  formatListingExperience,
  getListingTypeMeta,
} from "@/components/jobs/JobDetailModal";
import { listingsApi } from "@/lib/api/listings";
import { useAuth } from "@/hooks/useAuth";
import { useTalentStore } from "@/stores/talent-store";
import type {
  ApplicationProposalResponse,
  ApplicationStatusEnum,
  ListingResponse,
} from "@/types/listings";

interface MatchedJobItem {
  listing: ListingResponse;
  isSkillMatch: boolean;
}

function getStageBadgeStyle(status: ApplicationStatusEnum): {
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
    case "HIRED":
      return {
        label: status === "OFFERED" ? "Job Offer" : "Hired",
        classes: "border-[#059669] bg-[#ECFDF5] text-[#065F46]",
      };
    case "REJECTED":
    case "WITHDRAWN":
      return {
        label: status === "REJECTED" ? "Not Selected" : "Withdrawn",
        classes: "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]",
      };
  }
}

export function TalentDashboardView() {
  const { user, isAuthenticated } = useAuth();
  const { profile, isLoading: profileLoading, fetchProfile } = useTalentStore();

  const [applications, setApplications] = useState<
    ApplicationProposalResponse[]
  >([]);
  const [appsLoading, setAppsLoading] = useState(true);

  const [matchedJobs, setMatchedJobs] = useState<MatchedJobItem[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  // Popup Job Detail Modal State
  const [popupJob, setPopupJob] = useState<ListingResponse | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [autoOpenApply, setAutoOpenApply] = useState(false);
  const [freelanceModalOpen, setFreelanceModalOpen] = useState(false);

  const fetchedRecoKeyRef = useRef<string | null>(null);

  // 1. Load Profile & Applications once
  useEffect(() => {
    void fetchProfile();

    let active = true;
    void listingsApi
      .getMyApplications()
      .then((rows) => {
        if (active) setApplications(rows);
      })
      .catch(() => {
        if (active) setApplications([]);
      })
      .finally(() => {
        if (active) setAppsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchProfile]);

  // 2. Smart "Jobs Matched to Your Profile" Loader (Skills + City + Broad Fallback)
  const profileMatchKey = `${(profile?.skills || []).slice(0, 6).join(",")}|${profile?.current_city || ""}`;

  useEffect(() => {
    if (profileLoading && !profile) return;
    if (fetchedRecoKeyRef.current === profileMatchKey) return;
    fetchedRecoKeyRef.current = profileMatchKey;

    let active = true;
    setJobsLoading(true);

    const userSkills = (profile?.skills || [])
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const loadRecommendations = async () => {
      try {
        const merged: MatchedJobItem[] = [];
        const seenIds = new Set<string>();

        // Step A: Fetch jobs matching user's skills (if user has skills)
        if (userSkills.length > 0) {
          const skillRows = await listingsApi.search({
            skills: userSkills.slice(0, 8),
            limit: 6,
            offset: 0,
          });
          for (const row of skillRows) {
            if (!seenIds.has(row.id)) {
              seenIds.add(row.id);
              merged.push({ listing: row, isSkillMatch: true });
            }
          }
        }

        // Step B: Top up up to 6 cards with latest open roles so dashboard is never empty
        if (merged.length < 6) {
          const broadRows = await listingsApi.search({
            limit: 6,
            offset: 0,
          });
          for (const row of broadRows) {
            if (!seenIds.has(row.id)) {
              seenIds.add(row.id);
              const overlaps =
                userSkills.length > 0 &&
                row.skills_required.some((sk) =>
                  userSkills.includes(sk.trim().toLowerCase())
                );
              merged.push({ listing: row, isSkillMatch: overlaps });
            }
            if (merged.length >= 6) break;
          }
        }

        if (active) setMatchedJobs(merged);
      } catch {
        if (active) setMatchedJobs([]);
      } finally {
        if (active) setJobsLoading(false);
      }
    };

    void loadRecommendations();

    return () => {
      active = false;
    };
  }, [profileLoading, profile, profileMatchKey]);

  const stats = useMemo(() => {
    const inReviewCount = applications.filter((a) =>
      ["APPLIED", "VIEWED"].includes(a.status)
    ).length;
    const shortlistedInterviewCount = applications.filter((a) =>
      ["SHORTLISTED", "INTERVIEW", "OFFERED", "HIRED"].includes(a.status)
    ).length;

    return {
      total: applications.length,
      inReviewCount,
      shortlistedInterviewCount,
    };
  }, [applications]);

  const openJobPopup = useCallback(
    async (item: ListingResponse, openApply: boolean) => {
      setPopupJob(item);
      setAutoOpenApply(openApply);
      setPopupOpen(true);

      setIsLoadingDetail(true);
      try {
        const fresh = await listingsApi.getDetail(item.id);
        setPopupJob((prev) => (prev?.id === fresh.id ? fresh : prev));
      } catch {
        // Keep card summary if detail refresh fails
      } finally {
        setIsLoadingDetail(false);
      }
    },
    []
  );

  const handleListingApplied = useCallback((listingId: string) => {
    setMatchedJobs((prev) =>
      prev.map((entry) =>
        entry.listing.id === listingId
          ? {
              ...entry,
              listing: {
                ...entry.listing,
                has_applied: true,
                applications_count: entry.listing.applications_count + 1,
              },
            }
          : entry
      )
    );
    setPopupJob((prev) =>
      prev && prev.id === listingId
        ? {
            ...prev,
            has_applied: true,
            applications_count: prev.applications_count + 1,
          }
        : prev
    );
    void listingsApi.getMyApplications().then(setApplications).catch(() => {});
  }, []);

  const firstName = (user?.full_name || "there").split(" ")[0];
  const hasSkills = (profile?.skills?.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      {/* Friendly Alert if Google Drive Resume Link is Private */}
      {profile?.resume_drive_url &&
        profile.resume_link_status === "RESTRICTED_403" && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#DC2626] bg-[#FEF2F2] px-5 py-4 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-xs font-extrabold text-[#991B1B]">
                Your Google Drive resume link is currently private
              </p>
              <p className="mt-1 text-xs font-medium text-[#7F1D1D]">
                Hiring managers won&apos;t be able to view your CV until you open
                Google Drive and set sharing to{" "}
                <strong>&ldquo;Anyone with the link can view&rdquo;</strong>.
              </p>
            </div>
            <Link
              href="/profile"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#991B1B] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#7F1D1D]"
            >
              Update Resume Link
            </Link>
          </div>
        )}

      {/* 3-Column Desktop / Stacked Mobile Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_1fr] xl:grid-cols-[270px_1fr_290px]">
        {/* Left Column: Profile Summary, Boost & Navigation */}
        <DashboardSidebar
          profile={profile}
          fullName={user?.full_name || "Job Seeker"}
          email={user?.email || ""}
          onOpenFreelanceSoon={() => setFreelanceModalOpen(true)}
        />

        {/* Center Column: Welcome Banner, 4 Summary Cards & Matched Jobs */}
        <div className="min-w-0 space-y-6">
          <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#9E6B11]">
                Your Career Home
              </p>
              <h1 className="mt-1 truncate font-heading text-xl font-extrabold text-[#031233] sm:text-2xl">
                Good to see you, {firstName}
              </h1>
              <p className="mt-1 text-xs font-medium text-[#526071]">
                Here is how your applications are moving and the latest roles
                picked for you.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              {profile && profile.profile_completion_pct <= 25 && (
                <Link
                  href="/onboarding/talent"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#D99B26] px-4 text-xs font-extrabold text-[#031233] hover:bg-[#C48418]"
                >
                  Quick 3-Step Setup
                </Link>
              )}
              <Link
                href="/jobs"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
              >
                Browse All Jobs
              </Link>
            </div>
          </header>

          {/* 4 Summary Cards */}
          <DashboardKpiGrid
            profile={profile}
            isLoadingProfile={profileLoading}
            inReviewCount={stats.inReviewCount}
            shortlistedInterviewCount={stats.shortlistedInterviewCount}
            isLoadingApps={appsLoading}
          />

          {/* Jobs Matched to Your Profile */}
          <section
            aria-label="Jobs matched to your profile"
            className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6"
          >
            <div className="flex flex-col justify-between gap-2 border-b border-[#DCD7C9] pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                  Jobs Matched to Your Profile
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#526071]">
                  {hasSkills
                    ? `Matched with your skills: ${profile!.skills.slice(0, 4).join(", ")}`
                    : "Add your skills in My Profile to get personalized job matches"}
                </p>
              </div>

              <div className="flex items-center gap-3">
                {!hasSkills && (
                  <Link
                    href="/profile"
                    className="text-xs font-bold text-[#9E6B11] underline"
                  >
                    Add Skills
                  </Link>
                )}
                <Link
                  href="/jobs"
                  className="text-xs font-bold text-[#062463] underline decoration-[#D99B26] underline-offset-4 hover:text-[#9E6B11]"
                >
                  See all jobs &rarr;
                </Link>
              </div>
            </div>

            {jobsLoading ? (
              <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4"
                  >
                    <div className="h-3.5 w-24 rounded bg-[#E7E4DC]" />
                    <div className="mt-2.5 h-4 w-3/4 rounded bg-[#E7E4DC]" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-[#E7E4DC]" />
                  </div>
                ))}
              </div>
            ) : matchedJobs.length === 0 ? (
              <div className="mt-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-6 text-center">
                <p className="text-sm font-bold text-[#031233]">
                  No open jobs available right now
                </p>
                <p className="mt-1 text-xs text-[#526071]">
                  Check the main jobs directory for new roles posted across
                  India.
                </p>
                <Link
                  href="/jobs"
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF]"
                >
                  Explore Open Jobs
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {matchedJobs.map(({ listing: item, isSkillMatch }) => {
                  const meta = getListingTypeMeta(item.listing_type);
                  return (
                    <article
                      key={item.id}
                      onClick={() => void openJobPopup(item, false)}
                      className="flex min-w-0 flex-col justify-between rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4 transition-colors hover:border-[#062463] hover:bg-[#FFFFFF] cursor-pointer"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {isSkillMatch && (
                              <span className="inline-flex rounded border border-[#D99B26] bg-[#FDF8EC] px-2 py-0.5 text-[10px] font-bold text-[#9E6B11]">
                                Skill Match
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-[#526071]">
                            {item.work_mode}
                          </span>
                        </div>

                        <h3 className="mt-2.5 line-clamp-2 break-words font-heading text-sm font-extrabold leading-snug text-[#031233] sm:text-base">
                          {item.title}
                        </h3>

                        <p className="mt-1 text-xs font-medium text-[#526071]">
                          {item.location_city || "Remote / Anywhere in India"}{" "}
                          &bull;{" "}
                          {formatListingExperience(
                            item.min_exp_months,
                            item.max_exp_months
                          )}
                        </p>

                        <p className="tabular-figures mt-2 text-xs font-extrabold text-[#062463]">
                          {formatListingCompensation(item)}
                        </p>
                      </div>

                      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#DCD7C9] pt-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void openJobPopup(item, false);
                          }}
                          className="h-9 rounded-lg border border-[#062463] bg-[#FFFFFF] px-3 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
                        >
                          View Details
                        </button>

                        {item.has_applied ? (
                          <span className="flex h-9 items-center justify-center rounded-lg border border-[#059669] bg-[#ECFDF5] px-3 text-xs font-bold text-[#065F46]">
                            Applied &#10003;
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void openJobPopup(item, true);
                            }}
                            className="h-9 rounded-lg bg-[#062463] px-3 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
                          >
                            Apply Now
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Recent Updates & Company Privacy Blocker */}
        <aside
          aria-label="Recent updates and privacy settings"
          className="space-y-4 lg:col-span-2 xl:col-span-1 xl:sticky xl:top-24"
        >
          {/* Recent Application Updates */}
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between border-b border-[#DCD7C9] pb-3">
              <h2 className="font-heading text-sm font-extrabold text-[#031233]">
                Application Updates
              </h2>
              <Link
                href="/applications"
                className="text-xs font-bold text-[#062463] hover:underline"
              >
                View all ({stats.total})
              </Link>
            </div>

            {appsLoading ? (
              <p className="mt-4 text-xs text-[#526071]">
                Checking your applications...
              </p>
            ) : applications.length === 0 ? (
              <div className="mt-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4">
                <p className="text-xs font-bold text-[#031233]">
                  You haven&apos;t applied to any jobs yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#526071]">
                  Once you apply to a role, you&apos;ll see every update here—from
                  when a recruiter views your resume to interview invites.
                </p>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {applications.slice(0, 4).map((app) => {
                  const stage = getStageBadgeStyle(app.status);
                  return (
                    <div
                      key={app.id}
                      className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-bold ${stage.classes}`}
                        >
                          {stage.label}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-[#526071]">
                          {new Date(app.status_updated_at).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                            }
                          )}
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-[11px] font-bold text-[#031233]">
                        Application #{app.id.slice(0, 8).toUpperCase()}
                      </p>
                      {app.cover_note && (
                        <p className="mt-1 line-clamp-1 text-xs text-[#526071]">
                          {app.cover_note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Company Privacy Blocker Card */}
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5">
            <p className="text-[11px] font-bold text-[#9E6B11]">
              Job Search Privacy
            </p>
            <h2 className="mt-1 font-heading text-sm font-extrabold text-[#031233]">
              Hide Profile from Specific Companies
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#526071]">
              {profile?.blocked_employer_domains?.length
                ? `Your profile is hidden from ${profile.blocked_employer_domains.length} compan${profile.blocked_employer_domains.length === 1 ? "y" : "ies"} so their recruiters cannot see you are job hunting.`
                : "Want to keep your job search confidential? Block your current company's website domain so their HR team won't see your profile."}
            </p>

            {profile?.blocked_employer_domains &&
              profile.blocked_employer_domains.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.blocked_employer_domains.slice(0, 4).map((dom) => (
                    <span
                      key={dom}
                      className="rounded border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#031233]"
                    >
                      {dom}
                    </span>
                  ))}
                </div>
              )}

            <Link
              href="/profile"
              className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] transition-colors hover:bg-[#EEF3FB]"
            >
              Manage Privacy Settings
            </Link>
          </div>
        </aside>
      </div>

      {/* Shared Popup Job Detail & Apply Modal */}
      <JobDetailModal
        listing={popupJob}
        isOpen={popupOpen}
        isLoadingDetail={isLoadingDetail}
        isAuthenticated={isAuthenticated}
        autoOpenApply={autoOpenApply}
        onConsumeAutoApply={() => setAutoOpenApply(false)}
        onRequestAuth={() => {}}
        onAppliedSuccess={handleListingApplied}
        onClose={() => {
          setPopupOpen(false);
          setAutoOpenApply(false);
        }}
      />

      {/* Freelance Mode — Coming Soon Modal */}
      <FreelanceComingSoonModal
        isOpen={freelanceModalOpen}
        onClose={() => setFreelanceModalOpen(false)}
      />
    </div>
  );
}