"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTalentStore } from "@/stores/talent-store";
import type { TalentFullResponse } from "@/types/talent";

interface DashboardSidebarProps {
  profile: TalentFullResponse | null;
  fullName: string;
  email: string;
  onOpenFreelanceSoon: () => void;
}

const WORKSPACE_LINKS = [
  { label: "Dashboard", href: "/dashboard", hint: "Your overview & job matches" },
  { label: "Browse Jobs", href: "/jobs", hint: "Explore all open roles" },
  { label: "My Applications", href: "/applications", hint: "Track your interview status" },
  { label: "My Profile & Privacy", href: "/profile", hint: "Resume & company blocker" },
];

export function DashboardSidebar({
  profile,
  fullName,
  email,
  onOpenFreelanceSoon,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const { freshnessBumpedToday, bumpProfileFreshness } = useTalentStore();

  const [isBumping, setIsBumping] = useState(false);
  const [bumpNotice, setBumpNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const completionPct = profile?.profile_completion_pct ?? 10;
  const missingTip = getMissingProfileTip(profile);

  const handleFreshnessBoost = async () => {
    if (isBumping || freshnessBumpedToday) return;
    setIsBumping(true);
    setBumpNotice(null);

    const res = await bumpProfileFreshness();
    setBumpNotice({ ok: res.ok, text: res.message });
    setIsBumping(false);
  };

  return (
    <aside aria-label="Your profile and menu" className="w-full space-y-4">
      {/* 1. Profile Summary & Boost Card */}
      <div className="overflow-hidden rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]">
        <div className="h-14 bg-[#062463] px-5 pt-3.5">
          <span className="inline-block rounded border border-[#D99B26] bg-[#031233] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F4C95D]">
            Job Seeker
          </span>
        </div>

        <div className="px-5 pb-5 pt-4">
          <div className="min-w-0">
            <h2 className="truncate font-heading text-base font-extrabold text-[#031233]">
              {profile?.full_name || fullName}
            </h2>
            <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-[#526071]">
              {profile?.headline ||
                "Add a short headline so recruiters know what roles you are looking for"}
            </p>
            <p className="mt-1.5 truncate text-[11px] font-semibold text-[#062463]">
              {profile?.current_city || "Add your city"} &bull;{" "}
              <span className="font-normal text-[#526071]">{email}</span>
            </p>
          </div>

          {/* Profile Completion Box */}
          <div className="mt-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#031233]">Profile Completeness</span>
              <span className="font-mono font-extrabold text-[#062463]">
                {completionPct}%
              </span>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E7E4DC]">
              <div
                className="h-full rounded-full bg-[#062463] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(8, completionPct))}%`,
                }}
              />
            </div>

            {missingTip && (
              <p className="mt-2 text-[11px] font-medium leading-snug text-[#526071]">
                {missingTip}
              </p>
            )}

            <Link
              href="/profile"
              className="mt-2.5 inline-block text-xs font-bold text-[#062463] underline decoration-[#D99B26] underline-offset-2 hover:text-[#9E6B11]"
            >
              {completionPct < 100
                ? "Complete your profile →"
                : "Update your profile →"}
            </Link>
          </div>

          {/* 24-Hour Profile Boost */}
          <div className="mt-3.5">
            <button
              type="button"
              onClick={handleFreshnessBoost}
              disabled={isBumping || freshnessBumpedToday}
              className="h-10 w-full rounded-xl bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#E7E4DC] disabled:text-[#526071] cursor-pointer"
            >
              {isBumping
                ? "Boosting your profile..."
                : freshnessBumpedToday
                  ? "Boosted for Today ✓"
                  : "Boost Profile Visibility"}
            </button>

            <p className="mt-1.5 text-center text-[11px] text-[#526071]">
              Moves your profile higher when recruiters search today
            </p>

            {bumpNotice && (
              <p
                className={`mt-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                  bumpNotice.ok
                    ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                    : "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
                }`}
              >
                {bumpNotice.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 2. Quick Menu */}
      <nav
        aria-label="Dashboard menu"
        className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-2.5"
      >
        <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#526071]">
          Quick Menu
        </p>
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
          {WORKSPACE_LINKS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col rounded-xl px-3.5 py-2.5 transition-colors ${
                  active
                    ? "bg-[#062463] text-[#FFFFFF]"
                    : "bg-[#FFFFFF] text-[#031233] hover:bg-[#FAF9F6]"
                }`}
              >
                <span className="text-xs font-bold">{item.label}</span>
                <span
                  className={`text-[11px] ${
                    active ? "text-[#CBD5E1]" : "text-[#526071]"
                  }`}
                >
                  {item.hint}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Switch to Freelance Mode — Coming Soon */}
        <div className="mt-2 border-t border-[#DCD7C9] pt-2">
          <button
            type="button"
            onClick={onOpenFreelanceSoon}
            className="flex w-full items-center justify-between rounded-xl border border-[#D99B26] bg-[#FDF8EC] px-3.5 py-2.5 text-left transition-colors hover:bg-[#F7E8C3] cursor-pointer"
          >
            <div>
              <span className="block text-xs font-bold text-[#031233]">
                Freelance Mode
              </span>
              <span className="block text-[11px] font-medium text-[#526071]">
                Take on freelance projects
              </span>
            </div>
            <span className="rounded bg-[#031233] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F4C95D]">
              Soon
            </span>
          </button>
        </div>
      </nav>
    </aside>
  );
}

function getMissingProfileTip(profile: TalentFullResponse | null): string | null {
  if (!profile) return null;
  if (!profile.resume_drive_url) {
    return "Add your Google Drive resume link to boost your profile by 20%.";
  }
  if (profile.resume_link_status === "RESTRICTED_403") {
    return "Your Drive resume is private. Please set it to 'Anyone with the link'.";
  }
  if ((profile.skills?.length ?? 0) < 3) {
    return "Add at least 3 key skills to get better job recommendations.";
  }
  if (!profile.experience_json?.length && !profile.projects_json?.length) {
    return "Add your past work experience or a project so recruiters can review your work.";
  }
  if (profile.profile_completion_pct < 100) {
    return "Add your expected salary, notice period, or education to reach 100%.";
  }
  return "Great job! Your profile is complete and ready for recruiters.";
}