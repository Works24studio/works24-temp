"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ProfileEditModals,
  buildUpsertFromProfile,
  type ActiveProfileModal,
} from "@/components/talent/ProfileEditModals";
import { RecruiterPreviewModal } from "@/components/talent/RecruiterPreviewModal";
import { useAuth } from "@/hooks/useAuth";
import { useTalentStore } from "@/stores/talent-store";

export function TalentProfileStudioView() {
  const { user } = useAuth();
  const {
    profile,
    isLoading,
    isSaving,
    error,
    freshnessBumpedToday,
    fetchProfile,
    saveProfile,
    bumpProfileFreshness,
  } = useTalentStore();

  const [activeModal, setActiveModal] = useState<ActiveProfileModal>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const handleSavePayload = async (
    payload: Parameters<typeof saveProfile>[0]
  ) => {
    await saveProfile(payload);
    setStatusBanner({
      ok: true,
      text: "Profile updated successfully.",
    });
  };

  const handleDeleteExperience = async (index: number) => {
    if (!profile) return;
    const base = buildUpsertFromProfile(profile);
    await handleSavePayload({
      ...base,
      experience_json: base.experience_json.filter((_, idx) => idx !== index),
    });
  };

  const handleDeleteEducation = async (index: number) => {
    if (!profile) return;
    const base = buildUpsertFromProfile(profile);
    await handleSavePayload({
      ...base,
      education_json: base.education_json.filter((_, idx) => idx !== index),
    });
  };

  const handleDeleteProject = async (index: number) => {
    if (!profile) return;
    const base = buildUpsertFromProfile(profile);
    await handleSavePayload({
      ...base,
      projects_json: base.projects_json.filter((_, idx) => idx !== index),
    });
  };

  const handleBoost = async () => {
    const res = await bumpProfileFreshness();
    setStatusBanner({ ok: res.ok, text: res.message });
  };

  if (isLoading && !profile) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-44 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
        <div className="h-32 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
        <div className="h-40 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center">
        <p className="text-sm font-bold text-[#991B1B]">
          {error || "Could not load your profile."}
        </p>
        <button
          type="button"
          onClick={() => void fetchProfile(true)}
          className="mt-4 h-10 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
        >
          Reload Profile
        </button>
      </div>
    );
  }

  const expYears = Math.floor(profile.total_exp_months / 12);
  const expMonths = profile.total_exp_months % 12;

  const formatLpa = (inr: number | null) =>
    inr ? `₹${(inr / 100_000).toFixed(1).replace(/\.0$/, "")}L / yr` : "Not added";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between text-xs font-bold text-[#526071]">
        <Link href="/dashboard" className="text-[#062463] hover:underline">
          &larr; Back to Dashboard
        </Link>
        <span>
          Last updated{" "}
          {new Date(profile.updated_at).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>

      {/* Feedback Toast Banner */}
      {statusBanner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-bold ${
            statusBanner.ok
              ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
              : "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-Column LinkedIn Profile Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_300px]">
        {/* Left Primary Column: LinkedIn-Style Section Cards */}
        <div className="min-w-0 space-y-5">
          {/* 1. Profile Hero Card */}
          <section className="overflow-hidden rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]">
            <div className="flex h-24 items-start justify-between bg-[#062463] px-5 pt-4 sm:px-7">
              <span
                className={`rounded-md border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                  profile.is_open_to_jobs
                    ? "border-[#D99B26] bg-[#031233] text-[#F4C95D]"
                    : "border-[#526071] bg-[#031233] text-[#CBD5E1]"
                }`}
              >
                {profile.is_open_to_jobs
                  ? "Open to Work"
                  : "Profile Hidden from Search"}
              </span>

              <button
                type="button"
                onClick={() => setActiveModal({ kind: "INTRO" })}
                className="h-9 rounded-lg bg-[#FFFFFF] px-4 text-xs font-bold text-[#031233] hover:bg-[#FAF9F6] cursor-pointer"
              >
                Edit Intro
              </button>
            </div>

            <div className="px-5 pb-6 pt-5 sm:px-7">
              <h1 className="font-heading text-2xl font-extrabold text-[#031233] sm:text-3xl">
                {profile.full_name || user?.full_name}
              </h1>

              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#0B192C]">
                {profile.headline ||
                  "Add a headline to highlight your role and core expertise"}
              </p>

              <p className="mt-2 text-xs font-medium text-[#526071]">
                {profile.current_city || "Add current city"}
                {profile.preferred_locations.length > 0 &&
                  ` • Preferred: ${profile.preferred_locations.join(", ")}`}
                {" • "}
                <span className="text-[#031233]">{profile.email}</span>
              </p>

              {/* Equal-Height Salary, Experience & Notice Strip */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Experience
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-extrabold text-[#031233]">
                    {expYears}y {expMonths}m
                  </p>
                </div>

                <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Current CTC
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-extrabold text-[#031233]">
                    {formatLpa(profile.current_ctc_inr)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Expected CTC
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-extrabold text-[#062463]">
                    {formatLpa(profile.expected_ctc_inr)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
                    Notice Period
                  </p>
                  <p className="tabular-figures mt-1 text-sm font-extrabold text-[#031233]">
                    {profile.notice_period_days !== null
                      ? profile.notice_period_days === 0
                        ? "Immediate"
                        : `${profile.notice_period_days} Days`
                      : "Flexible"}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal({ kind: "INTRO" })}
                  className="h-10 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
                >
                  Edit Details &amp; Salary
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="h-10 rounded-xl border border-[#062463] bg-[#FFFFFF] px-5 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
                >
                  Preview Recruiter View
                </button>
              </div>
            </div>
          </section>

          {/* 2. About Card */}
          <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                About
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal({ kind: "ABOUT" })}
                className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
              >
                Edit
              </button>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#0B192C]">
              {profile.bio ||
                "Write a short summary about your work experience, strengths, and career goals."}
            </p>
          </section>

          {/* 3. Google Drive Resume & Links Card */}
          <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Resume &amp; Portfolio Links
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal({ kind: "RESUME_LINKS" })}
                className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
              >
                {profile.resume_drive_url ? "Edit Links" : "+ Add Resume"}
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#031233]">
                  Google Drive Resume
                </span>

                {profile.resume_drive_url ? (
                  <span
                    className={`rounded border px-2.5 py-0.5 text-[11px] font-bold ${
                      profile.resume_link_status === "ACCESSIBLE"
                        ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                        : profile.resume_link_status === "RESTRICTED_403"
                          ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
                          : "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
                    }`}
                  >
                    {profile.resume_link_status === "ACCESSIBLE"
                      ? "Verified & Public ✓"
                      : profile.resume_link_status === "RESTRICTED_403"
                        ? "Private Link — Fix Sharing"
                        : "Verifying Access..."}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#526071]">
                    Not added yet
                  </span>
                )}
              </div>

              {profile.resume_drive_url ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={profile.resume_drive_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate text-xs font-bold text-[#062463] underline"
                  >
                    {profile.resume_drive_url}
                  </a>
                  {profile.resume_link_status !== "ACCESSIBLE" && (
                    <button
                      type="button"
                      onClick={() => void fetchProfile(true)}
                      className="text-xs font-bold text-[#9E6B11] underline cursor-pointer"
                    >
                      Re-check Status
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-[#526071]">
                  Paste a shareable Google Drive PDF/Doc link so recruiters can
                  open your resume when you apply.
                </p>
              )}
            </div>

            {Object.keys(profile.portfolio_links || {}).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(profile.portfolio_links).map(([label, url]) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 py-2 text-xs font-bold capitalize text-[#062463] hover:border-[#062463]"
                  >
                    {label} &rarr;
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* 4. Experience Section (LinkedIn Timeline) */}
          <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Experience
              </h2>
              <button
                type="button"
                onClick={() =>
                  setActiveModal({ kind: "EXPERIENCE", index: null })
                }
                className="h-9 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
              >
                + Add Experience
              </button>
            </div>

            {profile.experience_json.length === 0 ? (
              <p className="mt-3 text-xs text-[#526071]">
                No work experience added yet. Add your current or previous roles
                to boost recruiter trust.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#DCD7C9]">
                {profile.experience_json.map((exp, idx) => (
                  <div
                    key={`${exp.company}-${idx}`}
                    className="py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-heading text-sm font-extrabold text-[#031233] sm:text-base">
                          {exp.role}
                        </h3>
                        <p className="mt-0.5 text-xs font-bold text-[#062463]">
                          {exp.company}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] font-medium text-[#526071]">
                          {exp.start_date} &ndash;{" "}
                          {exp.is_current ? "Present" : exp.end_date || ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveModal({ kind: "EXPERIENCE", index: idx })
                          }
                          className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteExperience(idx)}
                          className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#991B1B] hover:border-[#DC2626] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {exp.highlights && (
                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#0B192C]">
                        {exp.highlights}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Education Section */}
          <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Education
              </h2>
              <button
                type="button"
                onClick={() =>
                  setActiveModal({ kind: "EDUCATION", index: null })
                }
                className="h-9 rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
              >
                + Add Education
              </button>
            </div>

            {profile.education_json.length === 0 ? (
              <p className="mt-3 text-xs text-[#526071]">
                Add your college degree, diploma, or certification details.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#DCD7C9]">
                {profile.education_json.map((edu, idx) => (
                  <div
                    key={`${edu.institution}-${idx}`}
                    className="flex items-start justify-between gap-3 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <h3 className="font-heading text-sm font-extrabold text-[#031233] sm:text-base">
                        {edu.institution}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-[#0B192C]">
                        {edu.degree}
                        {edu.field ? ` • ${edu.field}` : ""}
                      </p>
                      {edu.graduation_year && (
                        <p className="mt-0.5 font-mono text-[11px] text-[#526071]">
                          Class of {edu.graduation_year}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveModal({ kind: "EDUCATION", index: idx })
                        }
                        className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteEducation(idx)}
                        className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#991B1B] hover:border-[#DC2626] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 6. Projects Section */}
          <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Key Projects
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal({ kind: "PROJECT", index: null })}
                className="h-9 rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
              >
                + Add Project
              </button>
            </div>

            {profile.projects_json.length === 0 ? (
              <p className="mt-3 text-xs text-[#526071]">
                Showcase real projects, case studies, or portfolios to stand
                out.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#DCD7C9]">
                {profile.projects_json.map((proj, idx) => (
                  <div
                    key={`${proj.title}-${idx}`}
                    className="py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-heading text-sm font-extrabold text-[#031233] sm:text-base">
                          {proj.title}
                        </h3>
                        {proj.live_url && (
                          <a
                            href={proj.live_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-block text-xs font-bold text-[#062463] underline"
                          >
                            View Project &rarr;
                          </a>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveModal({ kind: "PROJECT", index: idx })
                          }
                          className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProject(idx)}
                          className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#991B1B] hover:border-[#DC2626] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {proj.description && (
                      <p className="mt-2 text-xs leading-relaxed text-[#0B192C]">
                        {proj.description}
                      </p>
                    )}

                    {proj.tech_stack.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {proj.tech_stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-bold text-[#031233]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 7. Skills Section */}
          <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Skills ({profile.skills.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal({ kind: "SKILLS" })}
                className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
              >
                Edit Skills
              </button>
            </div>

            {profile.skills.length === 0 ? (
              <p className="mt-3 text-xs text-[#526071]">
                Add your core skills so recruiters can find you in search.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {profile.skills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-[#062463]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Rail: Profile Completeness, Visibility Boost & Privacy Blocker */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          {/* Profile Strength & Boost */}
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-extrabold text-[#031233]">
                Profile Completeness
              </h2>
              <span className="font-mono text-sm font-extrabold text-[#062463]">
                {profile.profile_completion_pct}%
              </span>
            </div>

            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E7E4DC]">
              <div
                className="h-full rounded-full bg-[#062463] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(10, profile.profile_completion_pct))}%`,
                }}
              />
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#526071]">
              Complete profiles appear higher when hiring teams search for
              candidates.
            </p>

            <button
              type="button"
              onClick={() => void handleBoost()}
              disabled={freshnessBumpedToday}
              className="mt-4 h-10 w-full rounded-xl bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#E7E4DC] disabled:text-[#526071] cursor-pointer"
            >
              {freshnessBumpedToday
                ? "Boosted for Today ✓"
                : "Boost Profile Visibility"}
            </button>
          </div>

          {/* Company Privacy Blocker Card */}
          <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5">
            <p className="text-[11px] font-bold text-[#9E6B11]">
              Confidential Job Search
            </p>
            <h2 className="mt-1 font-heading text-sm font-extrabold text-[#031233]">
              Blocked Companies
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#526071]">
              {profile.blocked_employer_domains.length > 0
                ? `${profile.blocked_employer_domains.length} company domain${profile.blocked_employer_domains.length === 1 ? "" : "s"} hidden from viewing your profile.`
                : "Block your current company's website domain so their HR team won't see your profile."}
            </p>

            {profile.blocked_employer_domains.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {profile.blocked_employer_domains.map((dom) => (
                  <span
                    key={dom}
                    className="rounded border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#031233]"
                  >
                    {dom}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveModal({ kind: "PRIVACY" })}
              className="mt-4 h-9 w-full rounded-xl border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
            >
              Manage Blocked Companies
            </button>
          </div>
        </aside>
      </div>

      {/* Section Edit Modals */}
      <ProfileEditModals
        modal={activeModal}
        profile={profile}
        isSaving={isSaving}
        onSavePayload={handleSavePayload}
        onClose={() => setActiveModal(null)}
      />

      {/* Recruiter Masked Preview Modal */}
      <RecruiterPreviewModal
        userId={profile.user_id || user?.id}
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}