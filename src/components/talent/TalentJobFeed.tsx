"use client";

import { useCallback, useEffect, useState } from "react";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import type {
  ListingResponse,
  ListingTypeEnum,
  WorkModeEnum,
} from "@/types/listings";
import type { TalentFullResponse } from "@/types/talent";

interface TalentJobFeedProps {
  profile: TalentFullResponse | null;
  onApplicationSubmitted: (listingId: string) => void;
}

const JOB_TYPE_FILTERS: Array<{ id: "ALL" | ListingTypeEnum; label: string }> = [
  { id: "ALL", label: "All Jobs" },
  { id: "FULL_TIME", label: "Full-Time" },
  { id: "BLUE_COLLAR_QUICK", label: "Local Direct" },
];

const WORK_MODE_FILTERS: Array<{ id: "" | WorkModeEnum; label: string }> = [
  { id: "", label: "Any Mode" },
  { id: "REMOTE", label: "Remote" },
  { id: "HYBRID", label: "Hybrid" },
  { id: "ONSITE", label: "On-Site" },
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
    ANNUAL_CTC: " / yr",
    MONTHLY_SALARY: " / mo",
    FIXED_PROJECT: " fixed",
    HOURLY_RATE: " / hr",
    TIERED_GIG: " starting",
  };

  if (min && max && min !== max) {
    return `${fmt(min)} – ${fmt(max)}${suffix[item.budget_type]}`;
  }
  return `${fmt(min || max || 0)}${suffix[item.budget_type]}`;
}

function formatExperience(minMonths: number, maxMonths: number | null): string {
  const minYrs = Math.floor(minMonths / 12);
  const maxYrs = maxMonths ? Math.floor(maxMonths / 12) : null;
  if (minYrs === 0 && (!maxYrs || maxYrs === 0)) return "0–1 Yrs";
  if (maxYrs && maxYrs > minYrs) return `${minYrs}–${maxYrs} Yrs`;
  return `${minYrs}+ Yrs`;
}

export function TalentJobFeed({
  profile,
  onApplicationSubmitted,
}: TalentJobFeedProps) {
  const [jobs, setJobs] = useState<ListingResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [matchMySkills, setMatchMySkills] = useState(true);
  const [listingType, setListingType] = useState<"ALL" | ListingTypeEnum>("ALL");
  const [workMode, setWorkMode] = useState<"" | WorkModeEnum>("");
  const [cityQuery, setCityQuery] = useState("");
  const [skillQuery, setSkillQuery] = useState("");

  // Inspect & Apply Modal State
  const [selectedJob, setSelectedJob] = useState<ListingResponse | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [screeningAnswers, setScreeningAnswers] = useState<
    Record<string, string>
  >({});
  const [isApplying, setIsApplying] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const loadJobs = useCallback(async () => {
    setIsLoading(true);
    try {
      const customTokens = skillQuery
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      const effectiveSkills =
        customTokens.length > 0
          ? customTokens
          : matchMySkills && profile?.skills && profile.skills.length > 0
            ? profile.skills.slice(0, 8)
            : undefined;

      const data = await listingsApi.search({
        listing_type: listingType === "ALL" ? undefined : listingType,
        work_mode: workMode || undefined,
        city: cityQuery.trim() || undefined,
        skills: effectiveSkills,
        limit: 24,
        offset: 0,
      });

      // Fallback to broad active feed if strict skill filter returns 0
      if (
        data.length === 0 &&
        effectiveSkills &&
        customTokens.length === 0 &&
        matchMySkills
      ) {
        const broad = await listingsApi.search({
          listing_type: listingType === "ALL" ? undefined : listingType,
          work_mode: workMode || undefined,
          city: cityQuery.trim() || undefined,
          limit: 24,
          offset: 0,
        });
        setJobs(broad);
      } else {
        setJobs(data);
      }
    } catch {
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  }, [
    skillQuery,
    matchMySkills,
    profile?.skills,
    listingType,
    workMode,
    cityQuery,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadJobs();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [loadJobs]);

  const openJobModal = async (job: ListingResponse) => {
    setSelectedJob(job);
    setCoverNote("");
    setScreeningAnswers({});
    setApplyFeedback(null);

    try {
      const fresh = await listingsApi.getDetail(job.id);
      setSelectedJob(fresh);
      setJobs((prev) =>
        prev.map((row) => (row.id === fresh.id ? fresh : row))
      );
    } catch {
      // Keep cached item on transient network failure
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    setIsApplying(true);
    setApplyFeedback(null);

    try {
      await listingsApi.applyOrBid(selectedJob.id, {
        cover_note: coverNote.trim() || null,
        screening_answers: screeningAnswers,
        bid_amount_inr:
          selectedJob.listing_type === "FREELANCE_PROJECT"
            ? selectedJob.budget_min_inr || 10000
            : null,
        estimated_days:
          selectedJob.listing_type === "FREELANCE_PROJECT" ? 14 : null,
        selected_gig_tier:
          selectedJob.listing_type === "FREELANCE_GIG" ? "BASIC" : null,
      });

      setSelectedJob((prev) =>
        prev
          ? {
              ...prev,
              has_applied: true,
              applications_count: prev.applications_count + 1,
            }
          : null
      );
      setJobs((prev) =>
        prev.map((row) =>
          row.id === selectedJob.id
            ? {
                ...row,
                has_applied: true,
                applications_count: row.applications_count + 1,
              }
            : row
        )
      );
      onApplicationSubmitted(selectedJob.id);
      setApplyFeedback({
        ok: true,
        message:
          "Application submitted. Your structured profile and Google Drive resume link have been shared with the employer.",
      });
    } catch (err) {
      setApplyFeedback({
        ok: false,
        message:
          err instanceof ApiError
            ? err.detail
            : "Unable to submit application. Please try again.",
      });
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Control Card */}
      <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-[#031233]">
              Recommended &amp; Active Jobs
            </h2>
            <p className="mt-0.5 text-xs text-[#526071]">
              {matchMySkills && profile?.skills && profile.skills.length > 0
                ? `Matched against your skills (${profile.skills.slice(0, 4).join(", ")}${profile.skills.length > 4 ? "..." : ""})`
                : "Showing all verified opportunities across India"}
            </p>
          </div>

          {profile?.skills && profile.skills.length > 0 && (
            <button
              type="button"
              onClick={() => setMatchMySkills((prev) => !prev)}
              className={`h-9 shrink-0 rounded-lg border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                matchMySkills
                  ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                  : "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233]"
              }`}
            >
              {matchMySkills ? "Skill Match: ON" : "Skill Match: OFF"}
            </button>
          )}
        </div>

        {/* Search Inputs */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <input
              type="text"
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              placeholder="Filter by skill (e.g., python, react, sales)"
              className="h-10 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-xs font-semibold text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="City (e.g., Bengaluru)"
              className="h-10 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-xs font-semibold text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Work Mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as "" | WorkModeEnum)}
              className="h-10 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-base sm:text-xs font-bold text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
            >
              {WORK_MODE_FILTERS.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Job Type Tabs */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {JOB_TYPE_FILTERS.map((tab) => {
            const active = listingType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setListingType(tab.id)}
                className={`h-8 rounded-md border px-3 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-[#062463] bg-[#EEF3FB] text-[#062463]"
                    : "border-[#DCD7C9] bg-[#FFFFFF] text-[#526071] hover:text-[#031233]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Job Feed Cards */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-40 rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-5"
            >
              <div className="h-4 w-32 rounded bg-[#F3F1EC]" />
              <div className="mt-3 h-5 w-2/3 rounded bg-[#F3F1EC]" />
              <div className="mt-3 h-4 w-1/2 rounded bg-[#F3F1EC]" />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center">
          <p className="text-sm font-bold text-[#031233]">
            No matching jobs found for your current filter.
          </p>
          <p className="mt-1 text-xs text-[#526071]">
            Try clearing your city or skill filter to browse all open roles.
          </p>
          <button
            type="button"
            onClick={() => {
              setSkillQuery("");
              setCityQuery("");
              setWorkMode("");
              setListingType("ALL");
              setMatchMySkills(false);
            }}
            className="mt-4 h-9 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 transition-colors hover:border-[#062463]"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#062463] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFFFFF]">
                      {job.listing_type.replaceAll("_", " ")}
                    </span>
                    <span className="rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-bold uppercase text-[#526071]">
                      {job.work_mode}
                    </span>
                    <span className="text-xs font-medium text-[#526071]">
                      {job.location_city || "Remote / Pan-India"} &bull;{" "}
                      {formatExperience(
                        job.min_exp_months,
                        job.max_exp_months
                      )}
                    </span>
                  </div>

                  <h3 className="mt-2 font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                    {job.title}
                  </h3>

                  <p className="tabular-figures mt-1 text-xs font-extrabold text-[#9E6B11] sm:text-sm">
                    {formatCompensation(job)}{" "}
                    <span className="font-semibold text-[#526071]">
                      &bull; {job.openings_count} Opening
                      {job.openings_count === 1 ? "" : "s"}
                    </span>
                  </p>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#526071]">
                    {job.description}
                  </p>

                  {job.skills_required.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.skills_required.slice(0, 6).map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-bold text-[#0B192C]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Column */}
                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                  <button
                    type="button"
                    onClick={() => void openJobModal(job)}
                    className="h-9 flex-1 rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer sm:flex-none"
                  >
                    View Job
                  </button>

                  {job.has_applied ? (
                    <span className="flex h-9 flex-1 items-center justify-center rounded-lg border border-[#059669] bg-[#ECFDF5] px-4 text-xs font-bold text-[#065F46] sm:flex-none">
                      Applied &#10003;
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void openJobModal(job)}
                      className="h-9 flex-1 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer sm:flex-none"
                    >
                      Apply Now
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Job Details & 1-Click Apply Modal */}
      {selectedJob && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#031233] bg-opacity-75 p-4"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#DCD7C9] bg-[#FAF9F6] px-6 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#062463] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FFFFFF]">
                    {selectedJob.listing_type.replaceAll("_", " ")}
                  </span>
                  <span className="rounded-md border border-[#DCD7C9] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-bold uppercase text-[#526071]">
                    {selectedJob.work_mode}
                  </span>
                </div>
                <h3 className="mt-2 font-heading text-xl font-extrabold text-[#031233]">
                  {selectedJob.title}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#526071]">
                  {selectedJob.location_city || "Remote"} &bull;{" "}
                  {formatCompensation(selectedJob)} &bull;{" "}
                  {formatExperience(
                    selectedJob.min_exp_months,
                    selectedJob.max_exp_months
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
                  Role Description
                </h4>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#0B192C]">
                  {selectedJob.description}
                </p>
              </div>

              {selectedJob.skills_required.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
                    Required Skills
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedJob.skills_required.map((sk) => (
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

              {applyFeedback && (
                <div
                  role="alert"
                  className={`rounded-lg border px-4 py-3 text-xs font-bold ${
                    applyFeedback.ok
                      ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                      : "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
                  }`}
                >
                  {applyFeedback.message}
                </div>
              )}

              {selectedJob.has_applied ? (
                <div className="rounded-lg border border-[#059669] bg-[#ECFDF5] p-4 text-center text-xs font-bold text-[#065F46]">
                  You have already applied to this position &#10003;
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitApplication}
                  className="space-y-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-5"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#031233]">
                      1-Click Application
                    </h4>
                    <span className="text-[11px] font-semibold text-[#526071]">
                      {profile?.resume_drive_url
                        ? "Attaches your Google Drive CV"
                        : "Profile snapshot attached"}
                    </span>
                  </div>

                  {selectedJob.screening_questions.map((q) => (
                    <div key={q.id}>
                      <label className="mb-1 block text-xs font-bold text-[#0B192C]">
                        {q.question}
                        {q.required ? " *" : ""}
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
                      Cover Note to Hiring Team (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="Briefly mention your relevant experience and notice period..."
                      className="w-full rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] p-3 text-base sm:text-sm focus:border-[#062463] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isApplying}
                    className="h-11 w-full rounded-lg bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:bg-[#94A3B8] cursor-pointer"
                  >
                    {isApplying ? "Submitting Application..." : "Submit Application"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}