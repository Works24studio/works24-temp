"use client";

import Link from "next/link";
import type { TalentFullResponse } from "@/types/talent";

interface DashboardKpiGridProps {
  profile: TalentFullResponse | null;
  isLoadingProfile: boolean;
  inReviewCount: number;
  shortlistedInterviewCount: number;
  isLoadingApps: boolean;
}

export function DashboardKpiGrid({
  profile,
  isLoadingProfile,
  inReviewCount,
  shortlistedInterviewCount,
  isLoadingApps,
}: DashboardKpiGridProps) {
  const resumeStatus = profile?.resume_drive_url
    ? profile.resume_link_status
    : "MISSING";

  const resumeBadge =
    resumeStatus === "ACCESSIBLE"
      ? {
          value: "Ready",
          sub: "Recruiters can open your CV",
          borderClass: "border-[#059669]",
          valueClass: "text-[#065F46]",
        }
      : resumeStatus === "RESTRICTED_403"
        ? {
            value: "Private Link",
            sub: "Change Drive access to public",
            borderClass: "border-[#DC2626]",
            valueClass: "text-[#991B1B]",
          }
        : resumeStatus === "UNCHECKED"
          ? {
              value: "Checking...",
              sub: "Verifying your Drive link",
              borderClass: "border-[#D99B26]",
              valueClass: "text-[#9E6B11]",
            }
          : {
              value: "Not Added",
              sub: "Add your Drive resume link",
              borderClass: "border-[#DCD7C9]",
              valueClass: "text-[#526071]",
            };

  return (
    <section aria-label="Your job search summary">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {/* Card 1: Profile Completeness */}
        <Link
          href="/profile"
          className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5 transition-colors hover:border-[#062463]"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Profile Score
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#062463]">
            {isLoadingProfile && !profile
              ? "—"
              : `${profile?.profile_completion_pct ?? 10}%`}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#526071]">
            {profile?.is_open_to_jobs
              ? "Open to new opportunities"
              : "Profile currently hidden"}
          </p>
        </Link>

        {/* Card 2: Applied Jobs */}
        <Link
          href="/applications"
          className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-4 sm:p-5 transition-colors hover:border-[#062463]"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Jobs Applied
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#031233]">
            {isLoadingApps ? "—" : inReviewCount}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#526071]">
            Waiting for recruiter review
          </p>
        </Link>

        {/* Card 3: Shortlists & Interviews */}
        <Link
          href="/applications"
          className={`flex min-h-[108px] flex-col justify-between rounded-2xl border bg-[#FFFFFF] p-4 sm:p-5 transition-colors hover:border-[#062463] ${
            shortlistedInterviewCount > 0
              ? "border-l-4 border-[#D99B26]"
              : "border-[#DCD7C9]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Shortlisted
          </p>
          <p className="tabular-figures mt-1 font-mono text-2xl font-extrabold text-[#9E6B11]">
            {isLoadingApps ? "—" : shortlistedInterviewCount}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#526071]">
            Shortlists &amp; interview calls
          </p>
        </Link>

        {/* Card 4: Resume Link Status */}
        <Link
          href="/profile"
          className={`flex min-h-[108px] flex-col justify-between rounded-2xl border bg-[#FFFFFF] p-4 sm:p-5 transition-colors hover:border-[#062463] ${resumeBadge.borderClass}`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#526071]">
            Resume Link
          </p>
          <p
            className={`mt-1 font-heading text-xl font-extrabold ${resumeBadge.valueClass}`}
          >
            {isLoadingProfile && !profile ? "—" : resumeBadge.value}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#526071]">
            {resumeBadge.sub}
          </p>
        </Link>
      </div>
    </section>
  );
}