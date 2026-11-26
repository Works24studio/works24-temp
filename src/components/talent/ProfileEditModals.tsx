"use client";

import { useEffect, useState } from "react";
import {
  driveResumeUrlSchema,
  educationItemSchema,
  experienceItemSchema,
  isValidDomainFormat,
  normalizeEmployerDomain,
  normalizeSkillTag,
  projectItemSchema,
} from "@/lib/validators/talent";
import type {
  EducationItem,
  ExperienceItem,
  ProjectItem,
  TalentFullResponse,
  TalentProfileUpsertRequest,
} from "@/types/talent";

export type ActiveProfileModal =
  | { kind: "INTRO" }
  | { kind: "ABOUT" }
  | { kind: "RESUME_LINKS" }
  | { kind: "EXPERIENCE"; index: number | null }
  | { kind: "EDUCATION"; index: number | null }
  | { kind: "PROJECT"; index: number | null }
  | { kind: "SKILLS" }
  | { kind: "PRIVACY" }
  | null;

interface ProfileEditModalsProps {
  modal: ActiveProfileModal;
  profile: TalentFullResponse;
  isSaving: boolean;
  onSavePayload: (payload: TalentProfileUpsertRequest) => Promise<void>;
  onClose: () => void;
}

export function buildUpsertFromProfile(
  profile: TalentFullResponse
): TalentProfileUpsertRequest {
  return {
    headline: profile.headline ?? null,
    bio: profile.bio ?? null,
    current_city: profile.current_city ?? null,
    preferred_locations: profile.preferred_locations ?? [],
    skills: profile.skills ?? [],
    total_exp_months: profile.total_exp_months ?? 0,
    resume_drive_url: profile.resume_drive_url ?? null,
    portfolio_links: profile.portfolio_links ?? {},
    experience_json: profile.experience_json ?? [],
    education_json: profile.education_json ?? [],
    projects_json: profile.projects_json ?? [],
    is_open_to_jobs: profile.is_open_to_jobs ?? true,
    current_ctc_inr: profile.current_ctc_inr ?? null,
    expected_ctc_inr: profile.expected_ctc_inr ?? null,
    notice_period_days: profile.notice_period_days ?? null,
    blocked_employer_domains: profile.blocked_employer_domains ?? [],
  };
}

export function ProfileEditModals({
  modal,
  profile,
  isSaving,
  onSavePayload,
  onClose,
}: ProfileEditModalsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  // INTRO state
  const [headline, setHeadline] = useState("");
  const [currentCity, setCurrentCity] = useState("");
  const [preferredLocInput, setPreferredLocInput] = useState("");
  const [expYears, setExpYears] = useState("0");
  const [expMonths, setExpMonths] = useState("0");
  const [currentCtcLpa, setCurrentCtcLpa] = useState("");
  const [expectedCtcLpa, setExpectedCtcLpa] = useState("");
  const [noticeDays, setNoticeDays] = useState<string>("30");
  const [openToJobs, setOpenToJobs] = useState(true);

  // ABOUT state
  const [bio, setBio] = useState("");

  // RESUME & LINKS state
  const [driveUrl, setDriveUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");

  // EXPERIENCE state
  const [expRole, setExpRole] = useState("");
  const [expCompany, setExpCompany] = useState("");
  const [expStart, setExpStart] = useState("");
  const [expEnd, setExpEnd] = useState("");
  const [expCurrent, setExpCurrent] = useState(false);
  const [expHighlights, setExpHighlights] = useState("");

  // EDUCATION state
  const [eduDegree, setEduDegree] = useState("");
  const [eduField, setEduField] = useState("");
  const [eduInstitution, setEduInstitution] = useState("");
  const [eduYear, setEduYear] = useState("");

  // PROJECT state
  const [projTitle, setProjTitle] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projStackInput, setProjStackInput] = useState("");

  // SKILLS state
  const [skillsDraft, setSkillsDraft] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  // PRIVACY state
  const [domainsDraft, setDomainsDraft] = useState<string[]>([]);
  const [domainInput, setDomainInput] = useState("");

  useEffect(() => {
    if (!modal) return;
    setFormError(null);

    if (modal.kind === "INTRO") {
      setHeadline(profile.headline || "");
      setCurrentCity(profile.current_city || "");
      setPreferredLocInput((profile.preferred_locations || []).join(", "));
      setExpYears(String(Math.floor((profile.total_exp_months || 0) / 12)));
      setExpMonths(String((profile.total_exp_months || 0) % 12));
      setCurrentCtcLpa(
        profile.current_ctc_inr
          ? String(Number((profile.current_ctc_inr / 100_000).toFixed(2)))
          : ""
      );
      setExpectedCtcLpa(
        profile.expected_ctc_inr
          ? String(Number((profile.expected_ctc_inr / 100_000).toFixed(2)))
          : ""
      );
      setNoticeDays(
        profile.notice_period_days !== null
          ? String(profile.notice_period_days)
          : ""
      );
      setOpenToJobs(profile.is_open_to_jobs);
    } else if (modal.kind === "ABOUT") {
      setBio(profile.bio || "");
    } else if (modal.kind === "RESUME_LINKS") {
      setDriveUrl(profile.resume_drive_url || "");
      setLinkedinUrl(profile.portfolio_links?.linkedin || "");
      setGithubUrl(profile.portfolio_links?.github || "");
      setWebsiteUrl(profile.portfolio_links?.website || "");
    } else if (modal.kind === "EXPERIENCE") {
      const existing =
        modal.index !== null ? profile.experience_json[modal.index] : null;
      setExpRole(existing?.role || "");
      setExpCompany(existing?.company || "");
      setExpStart(existing?.start_date || "");
      setExpEnd(existing?.end_date || "");
      setExpCurrent(existing?.is_current ?? false);
      setExpHighlights(existing?.highlights || "");
    } else if (modal.kind === "EDUCATION") {
      const existing =
        modal.index !== null ? profile.education_json[modal.index] : null;
      setEduDegree(existing?.degree || "");
      setEduField(existing?.field || "");
      setEduInstitution(existing?.institution || "");
      setEduYear(
        existing?.graduation_year ? String(existing.graduation_year) : ""
      );
    } else if (modal.kind === "PROJECT") {
      const existing =
        modal.index !== null ? profile.projects_json[modal.index] : null;
      setProjTitle(existing?.title || "");
      setProjUrl(existing?.live_url || "");
      setProjDesc(existing?.description || "");
      setProjStackInput((existing?.tech_stack || []).join(", "));
    } else if (modal.kind === "SKILLS") {
      setSkillsDraft([...(profile.skills || [])]);
      setSkillInput("");
    } else if (modal.kind === "PRIVACY") {
      setDomainsDraft([...(profile.blocked_employer_domains || [])]);
      setDomainInput("");
    }
  }, [modal, profile]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, onClose]);

  if (!modal) return null;

  const commitPayload = async (next: TalentProfileUpsertRequest) => {
    setFormError(null);
    try {
      await onSavePayload(next);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save changes."
      );
    }
  };

  const handleSaveIntro = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalMonths =
      Math.max(0, Number(expYears) || 0) * 12 +
      Math.min(11, Math.max(0, Number(expMonths) || 0));

    const preferredLocations = Array.from(
      new Set(
        preferredLocInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 10);

    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      headline: headline.trim() || null,
      current_city: currentCity.trim() || null,
      preferred_locations: preferredLocations,
      total_exp_months: Math.min(600, totalMonths),
      current_ctc_inr: currentCtcLpa
        ? Math.round(Number(currentCtcLpa) * 100_000)
        : null,
      expected_ctc_inr: expectedCtcLpa
        ? Math.round(Number(expectedCtcLpa) * 100_000)
        : null,
      notice_period_days: noticeDays !== "" ? Number(noticeDays) : null,
      is_open_to_jobs: openToJobs,
    });
  };

  const handleSaveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      bio: bio.trim() || null,
    });
  };

  const handleSaveResumeLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedUrl = driveResumeUrlSchema.safeParse(driveUrl);
    if (!parsedUrl.success) {
      setFormError(parsedUrl.error.issues[0]?.message || "Invalid Drive URL.");
      return;
    }

    const links: Record<string, string> = {};
    if (linkedinUrl.trim()) links.linkedin = linkedinUrl.trim();
    if (githubUrl.trim()) links.github = githubUrl.trim();
    if (websiteUrl.trim()) links.website = websiteUrl.trim();

    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      resume_drive_url: driveUrl.trim() || null,
      portfolio_links: links,
    });
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.kind !== "EXPERIENCE") return;

    const candidate: ExperienceItem = {
      role: expRole.trim(),
      company: expCompany.trim(),
      start_date: expStart.trim(),
      end_date: expCurrent ? null : expEnd.trim() || null,
      is_current: expCurrent,
      highlights: expHighlights.trim() || null,
    };

    const parsed = experienceItemSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || "Check experience fields.");
      return;
    }

    const list = [...(profile.experience_json || [])];
    if (modal.index !== null && list[modal.index]) {
      list[modal.index] = parsed.data;
    } else {
      list.unshift(parsed.data);
    }

    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      experience_json: list.slice(0, 20),
    });
  };

  const handleSaveEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.kind !== "EDUCATION") return;

    const candidate: EducationItem = {
      degree: eduDegree.trim(),
      field: eduField.trim() || null,
      institution: eduInstitution.trim(),
      graduation_year: eduYear ? Number(eduYear) : null,
    };

    const parsed = educationItemSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || "Check education fields.");
      return;
    }

    const list = [...(profile.education_json || [])];
    if (modal.index !== null && list[modal.index]) {
      list[modal.index] = parsed.data;
    } else {
      list.unshift(parsed.data);
    }

    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      education_json: list.slice(0, 10),
    });
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.kind !== "PROJECT") return;

    const stack = Array.from(
      new Set(
        projStackInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 15);

    const candidate: ProjectItem = {
      title: projTitle.trim(),
      live_url: projUrl.trim() || null,
      description: projDesc.trim() || null,
      tech_stack: stack,
    };

    const parsed = projectItemSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || "Check project fields.");
      return;
    }

    const list = [...(profile.projects_json || [])];
    if (modal.index !== null && list[modal.index]) {
      list[modal.index] = parsed.data;
    } else {
      list.unshift(parsed.data);
    }

    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      projects_json: list.slice(0, 15),
    });
  };

  const addSkillToken = () => {
    const clean = normalizeSkillTag(skillInput);
    if (!clean) return;
    if (!skillsDraft.includes(clean) && skillsDraft.length < 50) {
      setSkillsDraft((prev) => [...prev, clean]);
    }
    setSkillInput("");
  };

  const handleSaveSkills = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      skills: skillsDraft,
    });
  };

  const addDomainToken = () => {
    const clean = normalizeEmployerDomain(domainInput);
    if (!clean) return;
    if (!isValidDomainFormat(clean)) {
      setFormError("Enter a valid company website domain (e.g. tcs.com).");
      return;
    }
    setFormError(null);
    if (!domainsDraft.includes(clean) && domainsDraft.length < 25) {
      setDomainsDraft((prev) => [...prev, clean]);
    }
    setDomainInput("");
  };

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = buildUpsertFromProfile(profile);
    await commitPayload({
      ...base,
      blocked_employer_domains: domainsDraft,
    });
  };

  const modalTitleMap: Record<NonNullable<ActiveProfileModal>["kind"], string> = {
    INTRO: "Edit Intro, Location & Salary",
    ABOUT: "Edit About Summary",
    RESUME_LINKS: "Edit Google Drive Resume & Links",
    EXPERIENCE:
      modal.kind === "EXPERIENCE" && modal.index !== null
        ? "Edit Work Experience"
        : "Add Work Experience",
    EDUCATION:
      modal.kind === "EDUCATION" && modal.index !== null
        ? "Edit Education"
        : "Add Education",
    PROJECT:
      modal.kind === "PROJECT" && modal.index !== null
        ? "Edit Project"
        : "Add Key Project",
    SKILLS: "Edit Your Skills",
    PRIVACY: "Hide Profile from Specific Companies",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-profile-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#031233]/70 p-0 sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-[#DCD7C9] bg-[#FFFFFF] sm:max-h-[88dvh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCD7C9] bg-[#FAF9F6] px-5 py-4 sm:px-7">
          <h2
            id="w24-profile-modal-title"
            className="font-heading text-base font-extrabold text-[#031233] sm:text-lg"
          >
            {modalTitleMap[modal.kind]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
          >
            Close
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
            >
              {formError}
            </div>
          )}

          {/* 1. INTRO & SALARY FORM */}
          {modal.kind === "INTRO" && (
            <form onSubmit={handleSaveIntro} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Professional Headline
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Full-Stack Developer | React, Node.js & PostgreSQL"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Current City
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={currentCity}
                    onChange={(e) => setCurrentCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Preferred Cities (comma separated)
                  </label>
                  <input
                    type="text"
                    value={preferredLocInput}
                    onChange={(e) => setPreferredLocInput(e.target.value)}
                    placeholder="Bengaluru, Pune, Remote"
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Total Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={expYears}
                    onChange={(e) => setExpYears(e.target.value)}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Additional Months
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={11}
                    value={expMonths}
                    onChange={(e) => setExpMonths(e.target.value)}
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Current Salary (Lakhs / yr)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={currentCtcLpa}
                    onChange={(e) => setCurrentCtcLpa(e.target.value)}
                    placeholder="e.g. 12.5"
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Expected Salary (Lakhs / yr)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={expectedCtcLpa}
                    onChange={(e) => setExpectedCtcLpa(e.target.value)}
                    placeholder="e.g. 18"
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Notice Period
                  </label>
                  <select
                    value={noticeDays}
                    onChange={(e) => setNoticeDays(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-base sm:text-xs font-bold text-[#031233] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
                  >
                    <option value="">Not specified</option>
                    <option value="0">Immediate Joiner</option>
                    <option value="15">15 Days</option>
                    <option value="30">30 Days</option>
                    <option value="45">45 Days</option>
                    <option value="60">60 Days</option>
                    <option value="90">90 Days</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openToJobs}
                  onChange={(e) => setOpenToJobs(e.target.checked)}
                  className="h-4 w-4 accent-[#062463] cursor-pointer"
                />
                <span className="text-xs font-bold text-[#031233]">
                  Open to new job opportunities (show my profile in recruiter
                  searches)
                </span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          )}

          {/* 2. ABOUT SUMMARY FORM */}
          {modal.kind === "ABOUT" && (
            <form onSubmit={handleSaveAbout} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  About You &amp; Career Goals
                </label>
                <textarea
                  rows={6}
                  maxLength={2000}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share a brief summary of your background, key strengths, and the type of work you enjoy..."
                  className="mt-1.5 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 text-base sm:text-sm leading-relaxed focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <p className="mt-1 text-right font-mono text-[11px] text-[#526071]">
                  {bio.length} / 2000
                </p>
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save About"}
                </button>
              </div>
            </form>
          )}

          {/* 3. RESUME & PORTFOLIO LINKS FORM */}
          {modal.kind === "RESUME_LINKS" && (
            <form onSubmit={handleSaveResumeLinks} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Google Drive Resume Link
                </label>
                <input
                  type="url"
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#526071]">
                  In Google Drive, click <strong>Share</strong> and set General
                  Access to <strong>&ldquo;Anyone with the link&rdquo;</strong>{" "}
                  so hiring managers can open your CV.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  LinkedIn Profile URL (Optional)
                </label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/in/your-name"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  GitHub Profile URL (Optional)
                </label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/your-username"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Personal Website / Portfolio (Optional)
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourportfolio.in"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving & Checking..." : "Save Resume & Links"}
                </button>
              </div>
            </form>
          )}

          {/* 4. EXPERIENCE FORM */}
          {modal.kind === "EXPERIENCE" && (
            <form onSubmit={handleSaveExperience} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={expRole}
                  onChange={(e) => setExpRole(e.target.value)}
                  placeholder="e.g. Senior Product Designer"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="e.g. Razorpay"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs font-bold text-[#031233] cursor-pointer">
                <input
                  type="checkbox"
                  checked={expCurrent}
                  onChange={(e) => setExpCurrent(e.target.checked)}
                  className="h-4 w-4 accent-[#062463] cursor-pointer"
                />
                <span>I currently work in this role</span>
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Start Date (YYYY-MM) *
                  </label>
                  <input
                    type="text"
                    required
                    value={expStart}
                    onChange={(e) => setExpStart(e.target.value)}
                    placeholder="e.g. 2023-06"
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                {!expCurrent && (
                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      End Date (YYYY-MM)
                    </label>
                    <input
                      type="text"
                      value={expEnd}
                      onChange={(e) => setExpEnd(e.target.value)}
                      placeholder="e.g. 2025-11"
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Key Achievements &amp; Responsibilities
                </label>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={expHighlights}
                  onChange={(e) => setExpHighlights(e.target.value)}
                  placeholder="Describe what you built, led, or improved in this role..."
                  className="mt-1 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Experience"}
                </button>
              </div>
            </form>
          )}

          {/* 5. EDUCATION FORM */}
          {modal.kind === "EDUCATION" && (
            <form onSubmit={handleSaveEducation} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  School / College / University *
                </label>
                <input
                  type="text"
                  required
                  value={eduInstitution}
                  onChange={(e) => setEduInstitution(e.target.value)}
                  placeholder="e.g. Delhi Technological University"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Degree *
                  </label>
                  <input
                    type="text"
                    required
                    value={eduDegree}
                    onChange={(e) => setEduDegree(e.target.value)}
                    placeholder="e.g. B.Tech / MBA / B.Com"
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Graduation Year
                  </label>
                  <input
                    type="number"
                    min={1970}
                    max={2035}
                    value={eduYear}
                    onChange={(e) => setEduYear(e.target.value)}
                    placeholder="e.g. 2022"
                    className="tabular-figures mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Field of Study
                </label>
                <input
                  type="text"
                  value={eduField}
                  onChange={(e) => setEduField(e.target.value)}
                  placeholder="e.g. Computer Science & Engineering"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Education"}
                </button>
              </div>
            </form>
          )}

          {/* 6. PROJECT FORM */}
          {modal.kind === "PROJECT" && (
            <form onSubmit={handleSaveProject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="e.g. Real-Time Inventory & Billing Portal"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Project or GitHub Link (Optional)
                </label>
                <input
                  type="url"
                  value={projUrl}
                  onChange={(e) => setProjUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Tools &amp; Skills Used (comma separated)
                </label>
                <input
                  type="text"
                  value={projStackInput}
                  onChange={(e) => setProjStackInput(e.target.value)}
                  placeholder="React, FastAPI, PostgreSQL"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Short Summary
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Explain the problem solved and your role..."
                  className="mt-1 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Project"}
                </button>
              </div>
            </form>
          )}

          {/* 7. SKILLS FORM */}
          {modal.kind === "SKILLS" && (
            <form onSubmit={handleSaveSkills} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Add a Skill (press Enter or click Add)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkillToken();
                      }
                    }}
                    placeholder="e.g. python, figma, salesforce"
                    className="h-11 flex-1 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addSkillToken}
                    className="h-11 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {skillsDraft.length === 0 ? (
                  <p className="text-xs text-[#526071]">
                    No skills added yet. Add at least 3 skills to get tailored
                    job matches.
                  </p>
                ) : (
                  skillsDraft.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-[#062463]"
                    >
                      <span>{sk}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${sk}`}
                        onClick={() =>
                          setSkillsDraft((prev) =>
                            prev.filter((item) => item !== sk)
                          )
                        }
                        className="text-[#991B1B] hover:text-[#031233] cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : `Save Skills (${skillsDraft.length})`}
                </button>
              </div>
            </form>
          )}

          {/* 8. PRIVACY / COMPANY BLOCKER FORM */}
          {modal.kind === "PRIVACY" && (
            <form onSubmit={handleSavePrivacy} className="space-y-4">
              <p className="text-xs leading-relaxed text-[#526071]">
                Enter your current employer&apos;s website domain (for example{" "}
                <strong className="text-[#031233]">tcs.com</strong> or{" "}
                <strong className="text-[#031233]">infosys.com</strong>).
                Recruiters from these companies will not see your profile.
              </p>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Company Website Domain
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addDomainToken();
                      }
                    }}
                    placeholder="e.g. company.com"
                    className="h-11 flex-1 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addDomainToken}
                    className="h-11 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                  >
                    Block
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {domainsDraft.length === 0 ? (
                  <p className="text-xs text-[#526071]">
                    No companies blocked yet.
                  </p>
                ) : (
                  domainsDraft.map((dom) => (
                    <span
                      key={dom}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-bold text-[#031233]"
                    >
                      <span>{dom}</span>
                      <button
                        type="button"
                        aria-label={`Unblock ${dom}`}
                        onClick={() =>
                          setDomainsDraft((prev) =>
                            prev.filter((item) => item !== dom)
                          )
                        }
                        className="text-[#991B1B] hover:text-[#031233] cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Privacy List"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}