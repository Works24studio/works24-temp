"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useTalentStore } from "@/stores/talent-store";
import {
  GOOGLE_DRIVE_URL_REGEX,
  isValidDomainFormat,
  normalizeEmployerDomain,
  normalizeSkillTag,
  talentProfileUpsertSchema,
} from "@/lib/validators/talent";
import { ApiError } from "@/lib/api/client";

const STEPS = [
  { id: 1, title: "Role & Skills", subtitle: "Headline, city & core skills" },
  { id: 2, title: "Resume & CTC", subtitle: "Google Drive CV & notice period" },
  { id: 3, title: "Privacy & Launch", subtitle: "Employer shield & review" },
] as const;

const SUGGESTED_SKILLS = [
  "python",
  "react",
  "typescript",
  "node.js",
  "sql",
  "postgresql",
  "java",
  "aws",
  "product management",
  "data analysis",
  "sales",
  "digital marketing",
];

const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Remote",
];

const NOTICE_PERIOD_OPTIONS = [
  { label: "Immediate / Serving Notice (0 Days)", value: 0 },
  { label: "15 Days or Less", value: 15 },
  { label: "30 Days", value: 30 },
  { label: "60 Days", value: 60 },
  { label: "90 Days", value: 90 },
];

export default function TalentOnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile, isLoading, isSaving, fetchProfile, saveProfile } =
    useTalentStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [hydrated, setHydrated] = useState(false);

  // Step 1: Role, Experience & Skills
  const [headline, setHeadline] = useState("");
  const [currentCity, setCurrentCity] = useState("");
  const [preferredLocations, setPreferredLocations] = useState<string[]>([]);
  const [locationDraft, setLocationDraft] = useState("");
  const [expYears, setExpYears] = useState("0");
  const [expMonths, setExpMonths] = useState("0");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState("");

  // Step 2: Resume Drive URL & Compensation
  const [resumeDriveUrl, setResumeDriveUrl] = useState("");
  const [currentCtcLakhs, setCurrentCtcLakhs] = useState("");
  const [expectedCtcLakhs, setExpectedCtcLakhs] = useState("");
  const [noticePeriodDays, setNoticePeriodDays] = useState<number>(30);
  const [isOpenToJobs, setIsOpenToJobs] = useState(true);

  // Step 3: Privacy Shield & Bio
  const [bio, setBio] = useState("");
  const [blockedDomains, setBlockedDomains] = useState<string[]>([]);
  const [domainDraft, setDomainDraft] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (!profile || hydrated) return;

    setHeadline(profile.headline || "");
    setCurrentCity(profile.current_city || "");
    setPreferredLocations(profile.preferred_locations || []);
    setExpYears(String(Math.floor(profile.total_exp_months / 12)));
    setExpMonths(String(profile.total_exp_months % 12));
    setSkills(profile.skills || []);
    setResumeDriveUrl(profile.resume_drive_url || "");
    setCurrentCtcLakhs(
      profile.current_ctc_inr
        ? String(Number((profile.current_ctc_inr / 100_000).toFixed(2)))
        : ""
    );
    setExpectedCtcLakhs(
      profile.expected_ctc_inr
        ? String(Number((profile.expected_ctc_inr / 100_000).toFixed(2)))
        : ""
    );
    setNoticePeriodDays(profile.notice_period_days ?? 30);
    setIsOpenToJobs(profile.is_open_to_jobs);
    setBio(profile.bio || "");
    setBlockedDomains(profile.blocked_employer_domains || []);
    setHydrated(true);
  }, [profile, hydrated]);

  // Live deterministic completeness score preview
  const estimatedScore = useMemo(() => {
    let score = 10; // Base account verified
    if (headline.trim().length >= 5) score += 15;
    if (bio.trim().length >= 20) score += 10;
    if (currentCity.trim().length >= 2) score += 10;
    if (skills.length >= 3) score += 20;
    else if (skills.length > 0) score += 10;
    if (resumeDriveUrl.trim() && GOOGLE_DRIVE_URL_REGEX.test(resumeDriveUrl.trim())) {
      score += 20;
    }
    if (expectedCtcLakhs.trim().length > 0) score += 10;
    if ((profile?.experience_json?.length ?? 0) > 0) score += 5;
    return Math.min(100, score);
  }, [
    headline,
    bio,
    currentCity,
    skills.length,
    resumeDriveUrl,
    expectedCtcLakhs,
    profile?.experience_json?.length,
  ]);

  const handleAddSkill = (raw: string) => {
    const clean = normalizeSkillTag(raw);
    if (!clean) return;
    if (skills.includes(clean)) {
      setSkillDraft("");
      return;
    }
    if (skills.length >= 50) {
      setErrorMsg("Maximum 50 skills allowed.");
      return;
    }
    setSkills((prev) => [...prev, clean]);
    setSkillDraft("");
    setErrorMsg(null);
  };

  const handleAddPreferredLocation = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (preferredLocations.some((l) => l.toLowerCase() === clean.toLowerCase())) {
      setLocationDraft("");
      return;
    }
    if (preferredLocations.length >= 10) return;
    setPreferredLocations((prev) => [...prev, clean]);
    setLocationDraft("");
  };

  const handleAddBlockedDomain = () => {
    const normalized = normalizeEmployerDomain(domainDraft);
    if (!normalized) return;
    if (!isValidDomainFormat(normalized)) {
      setErrorMsg(
        "Enter a valid company domain (e.g. tcs.com or infosys.com)."
      );
      return;
    }
    if (!blockedDomains.includes(normalized)) {
      setBlockedDomains((prev) => [...prev, normalized]);
    }
    setDomainDraft("");
    setErrorMsg(null);
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (headline.trim().length < 4) {
        setErrorMsg("Please enter a professional headline (e.g., Backend Engineer or Sales Executive).");
        return;
      }
      if (currentCity.trim().length < 2) {
        setErrorMsg("Please enter your current city.");
        return;
      }
      if (skills.length === 0) {
        setErrorMsg("Add at least 1 core skill so matching roles appear on your dashboard.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const trimmedUrl = resumeDriveUrl.trim();
      if (trimmedUrl && !GOOGLE_DRIVE_URL_REGEX.test(trimmedUrl)) {
        setErrorMsg(
          "Please enter a valid HTTPS Google Drive or Google Docs link (https://drive.google.com/file/d/...)."
        );
        return;
      }
      setStep(3);
    }
  };

  const handleFinishOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const totalExpMonths =
      Math.max(0, Number(expYears) || 0) * 12 +
      Math.min(11, Math.max(0, Number(expMonths) || 0));

    const currentCtcInr = currentCtcLakhs.trim()
      ? Math.round(Number(currentCtcLakhs) * 100_000)
      : null;

    const expectedCtcInr = expectedCtcLakhs.trim()
      ? Math.round(Number(expectedCtcLakhs) * 100_000)
      : null;

    const rawPayload = {
      headline: headline.trim(),
      bio: bio.trim() || null,
      current_city: currentCity.trim(),
      preferred_locations:
        preferredLocations.length > 0
          ? preferredLocations
          : currentCity.trim()
            ? [currentCity.trim()]
            : [],
      skills,
      total_exp_months: totalExpMonths,
      resume_drive_url: resumeDriveUrl.trim() || null,
      portfolio_links: profile?.portfolio_links ?? {},
      experience_json: profile?.experience_json ?? [],
      education_json: profile?.education_json ?? [],
      projects_json: profile?.projects_json ?? [],
      is_open_to_jobs: isOpenToJobs,
      current_ctc_inr: currentCtcInr,
      expected_ctc_inr: expectedCtcInr,
      notice_period_days: noticePeriodDays,
      blocked_employer_domains: blockedDomains,
    };

    const parsed = talentProfileUpsertSchema.safeParse(rawPayload);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Please verify your profile inputs."
      );
      return;
    }

    try {
      await saveProfile({
        ...parsed.data,
        resume_drive_url: parsed.data.resume_drive_url || null,
      });

      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("w24_pending_candidate_phone");
      }

      router.replace("/dashboard");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.detail
          : "Unable to save your profile. Please try again."
      );
    }
  };

  if (isLoading && !profile) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center text-xs font-bold text-[#526071]">
        Preparing your onboarding workspace...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Top Progress & Live Score Header Card */}
      <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#DCD7C9] pb-6 sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded-md bg-[#EEF3FB] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#062463]">
              Candidate Onboarding
            </span>
            <h1 className="mt-1.5 font-heading text-xl font-bold tracking-tight text-[#031233] sm:text-2xl">
              Welcome{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""} — Complete Your Profile
            </h1>
            <p className="mt-1 text-xs text-[#526071] sm:text-sm">
              Set up your core skills, Google Drive resume, and privacy preferences in 60 seconds.
            </p>
          </div>

          <div className="shrink-0 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-4 py-2.5 text-left sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#526071]">
              Profile Strength
            </p>
            <p className="font-mono text-lg font-extrabold text-[#062463]">
              {estimatedScore}%
            </p>
          </div>
        </div>

        {/* 3-Step Indicator Bar */}
        <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          {STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isCompleted = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id < step) {
                    setErrorMsg(null);
                    setStep(item.id);
                  }
                }}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  isCurrent
                    ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                    : isCompleted
                      ? "border-[#059669] bg-[#ECFDF5] text-[#065F46] cursor-pointer"
                      : "border-[#DCD7C9] bg-[#FAF9F6] text-[#526071] cursor-default"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase">
                    Step 0{item.id}
                  </span>
                  {isCompleted && (
                    <span className="text-xs font-extrabold">&#10003;</span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs font-bold">{item.title}</p>
                <p
                  className={`mt-0.5 hidden truncate text-[11px] sm:block ${
                    isCurrent ? "text-[#CBD5E1]" : "opacity-80"
                  }`}
                >
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]"
          >
            {errorMsg}
          </div>
        )}

        {/* STEP 1: ROLE, EXPERIENCE & SKILLS */}
        {step === 1 && (
          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="onb-headline"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Professional Headline <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="onb-headline"
                type="text"
                maxLength={180}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., Senior Backend Engineer (Python / FastAPI) or Account Executive"
                className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onb-city"
                  className="mb-1.5 block text-xs font-bold text-[#0B192C]"
                >
                  Current City <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="onb-city"
                  type="text"
                  list="onb-city-list"
                  value={currentCity}
                  onChange={(e) => setCurrentCity(e.target.value)}
                  placeholder="e.g., Bengaluru"
                  className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <datalist id="onb-city-list">
                  {CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold text-[#0B192C]">
                  Total Work Experience
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex h-11 items-center rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3">
                    <input
                      type="number"
                      min={0}
                      max={45}
                      aria-label="Experience Years"
                      value={expYears}
                      onChange={(e) => setExpYears(e.target.value)}
                      className="w-full bg-transparent font-mono text-base sm:text-sm font-bold text-[#0B192C] focus:outline-none"
                    />
                    <span className="ml-1.5 text-xs font-semibold text-[#526071]">
                      Yrs
                    </span>
                  </div>

                  <div className="flex h-11 items-center rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3">
                    <input
                      type="number"
                      min={0}
                      max={11}
                      aria-label="Experience Months"
                      value={expMonths}
                      onChange={(e) => setExpMonths(e.target.value)}
                      className="w-full bg-transparent font-mono text-base sm:text-sm font-bold text-[#0B192C] focus:outline-none"
                    />
                    <span className="ml-1.5 text-xs font-semibold text-[#526071]">
                      Mos
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Preferred Work Locations */}
            <div>
              <label
                htmlFor="onb-pref-loc"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Preferred Job Locations
              </label>
              <div className="flex gap-2">
                <input
                  id="onb-pref-loc"
                  type="text"
                  list="onb-city-list"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddPreferredLocation(locationDraft);
                    }
                  }}
                  placeholder="Add city or Remote and press Add"
                  className="h-10 flex-1 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddPreferredLocation(locationDraft)}
                  className="h-10 rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
                >
                  Add
                </button>
              </div>

              {preferredLocations.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {preferredLocations.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-1 text-xs font-bold text-[#031233]"
                    >
                      {loc}
                      <button
                        type="button"
                        onClick={() =>
                          setPreferredLocations((prev) =>
                            prev.filter((item) => item !== loc)
                          )
                        }
                        className="text-[#526071] hover:text-[#DC2626] cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Core Skills */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="onb-skills"
                  className="text-xs font-bold text-[#0B192C]"
                >
                  Core Skills <span className="text-[#DC2626]">*</span>
                </label>
                <span className="text-[11px] font-semibold text-[#526071]">
                  {skills.length >= 3
                    ? "3+ skills added (+20% score)"
                    : "Add at least 3 skills for +20% profile strength"}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="onb-skills"
                  type="text"
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      handleAddSkill(skillDraft);
                    }
                  }}
                  placeholder="Type a skill (e.g., Python, React, Sales) and press Enter"
                  className="h-10 flex-1 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddSkill(skillDraft)}
                  className="h-10 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
                >
                  Add
                </button>
              </div>

              {/* Selected Skills */}
              {skills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#062463] px-2.5 py-1 text-xs font-bold text-[#FFFFFF]"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((prev) => prev.filter((s) => s !== skill))
                        }
                        className="text-[#CBD5E1] hover:text-[#FFFFFF] cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Suggestions */}
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-[#526071]">
                  Popular skills:
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.filter((s) => !skills.includes(s))
                    .slice(0, 8)
                    .map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleAddSkill(item)}
                        className="rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#0B192C] hover:border-[#062463] cursor-pointer"
                      >
                        + {item}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-[#DCD7C9] pt-5">
              <button
                type="button"
                onClick={handleNextStep}
                className="h-11 w-full rounded-lg bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer sm:w-auto"
              >
                Continue to Resume &amp; CTC &rarr;
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: GOOGLE DRIVE RESUME & COMPENSATION */}
        {step === 2 && (
          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="onb-drive-url"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Google Drive Resume Link{" "}
                <span className="font-semibold text-[#9E6B11]">
                  (+20% Profile Strength)
                </span>
              </label>
              <input
                id="onb-drive-url"
                type="url"
                value={resumeDriveUrl}
                onChange={(e) => setResumeDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/your-file-id/view?usp=sharing"
                className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
              <div className="mt-2 rounded-lg border border-[#D99B26] bg-[#FDF8EC] px-3.5 py-2.5 text-xs text-[#031233]">
                <span className="font-bold text-[#9E6B11]">Important:</span>{" "}
                Works24 does not store PDF files on third-party buckets. In
                Google Drive, click <strong>Share &rarr; General Access &rarr; Anyone with the link (Viewer)</strong> so our automated check marks your CV as verified.
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onb-curr-ctc"
                  className="mb-1.5 block text-xs font-bold text-[#0B192C]"
                >
                  Current Annual CTC (in Lakhs INR)
                </label>
                <div className="flex h-11 items-center rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 focus-within:border-[#062463] focus-within:bg-[#FFFFFF]">
                  <span className="mr-1.5 font-mono text-xs font-bold text-[#526071]">
                    ₹
                  </span>
                  <input
                    id="onb-curr-ctc"
                    type="number"
                    step="0.1"
                    min={0}
                    max={500}
                    value={currentCtcLakhs}
                    onChange={(e) => setCurrentCtcLakhs(e.target.value)}
                    placeholder="e.g., 12.5"
                    className="w-full bg-transparent font-mono text-base sm:text-sm font-bold text-[#0B192C] focus:outline-none"
                  />
                  <span className="ml-1.5 text-xs font-semibold text-[#526071]">
                    LPA
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="onb-exp-ctc"
                  className="mb-1.5 block text-xs font-bold text-[#0B192C]"
                >
                  Expected Annual CTC (in Lakhs INR)
                </label>
                <div className="flex h-11 items-center rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 focus-within:border-[#062463] focus-within:bg-[#FFFFFF]">
                  <span className="mr-1.5 font-mono text-xs font-bold text-[#526071]">
                    ₹
                  </span>
                  <input
                    id="onb-exp-ctc"
                    type="number"
                    step="0.1"
                    min={0}
                    max={500}
                    value={expectedCtcLakhs}
                    onChange={(e) => setExpectedCtcLakhs(e.target.value)}
                    placeholder="e.g., 16.0"
                    className="w-full bg-transparent font-mono text-base sm:text-sm font-bold text-[#0B192C] focus:outline-none"
                  />
                  <span className="ml-1.5 text-xs font-semibold text-[#526071]">
                    LPA
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="onb-notice"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Notice Period
              </label>
              <select
                id="onb-notice"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm font-semibold text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
              >
                {NOTICE_PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-4">
              <div>
                <p className="text-xs font-bold text-[#031233]">
                  Actively Looking for Job Opportunities
                </p>
                <p className="mt-0.5 text-[11px] text-[#526071]">
                  Make your profile visible to verified recruiters in search results
                </p>
              </div>
              <input
                type="checkbox"
                checked={isOpenToJobs}
                onChange={(e) => setIsOpenToJobs(e.target.checked)}
                className="h-4 w-4 accent-[#062463] cursor-pointer"
              />
            </label>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#DCD7C9] pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(1);
                }}
                className="h-11 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-5 text-xs font-bold text-[#526071] hover:border-[#031233] hover:text-[#031233] cursor-pointer"
              >
                &larr; Back
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                className="h-11 rounded-lg bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
              >
                Continue to Privacy &amp; Launch &rarr;
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PRIVACY SHIELD & LAUNCH */}
        {step === 3 && (
          <form onSubmit={handleFinishOnboarding} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="onb-bio"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Professional Summary (Optional — +10% Strength)
              </label>
              <textarea
                id="onb-bio"
                rows={3}
                maxLength={2000}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Briefly summarize your core strengths, key achievements, and target roles..."
                className="w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            {/* Current Employer Domain Blocker */}
            <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4 sm:p-5">
              <p className="text-xs font-bold text-[#031233]">
                Current Employer Privacy Shield (Optional)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#526071]">
                Block your current company&apos;s email domain (e.g.,{" "}
                <span className="font-mono font-semibold text-[#031233]">
                  tcs.com
                </span>
                ) so recruiters from that organization cannot discover your profile.
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={domainDraft}
                  onChange={(e) => setDomainDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddBlockedDomain();
                    }
                  }}
                  placeholder="e.g., yourcompany.com"
                  className="h-10 flex-1 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddBlockedDomain}
                  className="h-10 rounded-lg border border-[#062463] bg-[#FFFFFF] px-4 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] cursor-pointer"
                >
                  Block Domain
                </button>
              </div>

              {blockedDomains.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {blockedDomains.map((dom) => (
                    <span
                      key={dom}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DC2626] bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs font-bold text-[#991B1B]"
                    >
                      {dom}
                      <button
                        type="button"
                        onClick={() =>
                          setBlockedDomains((prev) =>
                            prev.filter((d) => d !== dom)
                          )
                        }
                        className="hover:opacity-75 cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#DCD7C9] pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setErrorMsg(null);
                  setStep(2);
                }}
                className="h-11 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-5 text-xs font-bold text-[#526071] hover:border-[#031233] hover:text-[#031233] cursor-pointer"
              >
                &larr; Back
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="h-11 rounded-lg bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:bg-[#94A3B8] cursor-pointer"
              >
                {isSaving
                  ? "Saving Profile..."
                  : "Complete Setup & Go to Dashboard"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}