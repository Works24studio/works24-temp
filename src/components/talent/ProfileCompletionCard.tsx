"use client";

import { useState } from "react";
import Link from "next/link";
import { useTalentStore } from "@/stores/talent-store";
import type { TalentFullResponse } from "@/types/talent";

interface ProfileCompletionCardProps {
  profile: TalentFullResponse;
}

export function ProfileCompletionCard({ profile }: ProfileCompletionCardProps) {
  const { freshnessBumpedToday, bumpProfileFreshness } = useTalentStore();
  const [isBumping, setIsBumping] = useState(false);
  const [boostToast, setBoostToast] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const missingSteps: string[] = [];
  if (!profile.headline || profile.headline.trim().length < 8) {
    missingSteps.push("Add a detailed professional headline (+10%)");
  }
  if (profile.skills.length < 3) {
    missingSteps.push("Add at least 3 core skills (+20%)");
  }
  if (!profile.resume_drive_url) {
    missingSteps.push("Link your Google Drive resume (+20%)");
  }
  if (
    profile.experience_json.length === 0 &&
    profile.projects_json.length === 0
  ) {
    missingSteps.push("Add work experience or a project (+20%)");
  }
  if (profile.education_json.length === 0) {
    missingSteps.push("Add your education history (+10%)");
  }

  const handleBoostClick = async () => {
    setIsBumping(true);
    setBoostToast(null);
    const result = await bumpProfileFreshness();
    setBoostToast(result);
    setIsBumping(false);
  };

  return (
    <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#526071]">
            Profile Readiness
          </p>
          <h2 className="mt-1 font-heading text-lg font-extrabold text-[#031233]">
            {profile.profile_completion_pct}% Complete
          </h2>
        </div>

        <Link
          href="/profile"
          className="rounded-lg border border-[#062463] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#062463] transition-colors hover:bg-[#EEF3FB]"
        >
          Edit Profile
        </Link>
      </div>

      {/* Solid Progress Bar */}
      <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-sm bg-[#F3F1EC]">
        <div
          className="h-full bg-[#062463] transition-all duration-300"
          style={{ width: `${Math.min(100, profile.profile_completion_pct)}%` }}
        />
      </div>

      {/* Google Drive Resume Link Health Banner */}
      <div className="mt-4 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#031233]">
            Google Drive Resume
          </span>
          {!profile.resume_drive_url ? (
            <span className="rounded-sm bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#991B1B]">
              Missing
            </span>
          ) : profile.resume_link_status === "ACCESSIBLE" ? (
            <span className="rounded-sm bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#065F46]">
              Verified Public
            </span>
          ) : profile.resume_link_status === "RESTRICTED_403" ? (
            <span className="rounded-sm bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#991B1B]">
              Restricted Access
            </span>
          ) : (
            <span className="rounded-sm bg-[#FDF8EC] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#9E6B11]">
              Verifying Link
            </span>
          )}
        </div>

        {profile.resume_link_status === "RESTRICTED_403" && (
          <p className="mt-2 text-[11px] font-semibold leading-relaxed text-[#991B1B]">
            Your Google Drive file is private. Open Drive &rarr; Share &rarr; set General Access to{" "}
            <strong>Anyone with the link (Viewer)</strong>, then re-save in{" "}
            <Link href="/profile" className="underline">
              Full Profile
            </Link>
            .
          </p>
        )}

        {!profile.resume_drive_url && (
          <p className="mt-1.5 text-[11px] text-[#526071]">
            Add a public Google Drive link to unlock 1-click applications and boost profile strength by 20%.
          </p>
        )}
      </div>

      {/* Next Recommended Actions */}
      {missingSteps.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] font-bold text-[#0B192C]">
            Boost your recruiter visibility:
          </p>
          <ul className="mt-2 space-y-1.5">
            {missingSteps.slice(0, 3).map((step) => (
              <li
                key={step}
                className="flex items-start gap-2 text-[11px] font-medium text-[#526071]"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D99B26]" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 24-Hour Freshness Rank Booster */}
      <div className="mt-5 border-t border-[#DCD7C9] pt-4">
        <button
          type="button"
          disabled={isBumping || freshnessBumpedToday}
          onClick={handleBoostClick}
          className="h-10 w-full rounded-lg bg-[#D99B26] px-4 text-xs font-extrabold text-[#031233] transition-colors hover:bg-[#C48418] disabled:cursor-not-allowed disabled:bg-[#F3F1EC] disabled:text-[#526071] cursor-pointer"
        >
          {isBumping
            ? "Boosting Visibility..."
            : freshnessBumpedToday
              ? "Profile Boosted for Today ✓"
              : "Boost Profile Freshness (Free)"}
        </button>

        {boostToast && (
          <p
            className={`mt-2.5 rounded-lg border px-3 py-2 text-[11px] font-semibold ${
              boostToast.ok
                ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                : "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
            }`}
          >
            {boostToast.message}
          </p>
        )}
      </div>
    </div>
  );
}