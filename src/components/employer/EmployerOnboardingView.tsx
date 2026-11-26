"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { organizationsApi } from "@/lib/api/organizations";
import {
  COMPANY_SIZE_OPTIONS,
  extractEmailDomain,
  normalizeCinInput,
  normalizeGstinInput,
  organizationCreateSchema,
} from "@/lib/validators/organizations";
import { useAuth } from "@/hooks/useAuth";
import type {
  CompanySizeOption,
  MyOrgSummaryResponse,
} from "@/types/organizations";

export function EmployerOnboardingView() {
  const router = useRouter();
  const { user } = useAuth();

  const [checkingOrgs, setCheckingOrgs] = useState(true);
  const [pendingInvites, setPendingInvites] = useState<MyOrgSummaryResponse[]>(
    []
  );
  const [acceptingOrgId, setAcceptingOrgId] = useState<string | null>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [legalName, setLegalName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [industry, setIndustry] = useState("");
  const [companySize, setCompanySize] = useState<CompanySizeOption>("11-50");
  const [headquartersCity, setHeadquartersCity] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [about, setAbout] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [gstin, setGstin] = useState("");
  const [cin, setCin] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const workDomain = user?.email ? extractEmailDomain(user.email) : "";

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedHiringType = window.sessionStorage.getItem(
        "w24_employer_hiring_type"
      );
      if (savedHiringType === "CONSULTANCY") {
        setIndustry("Staffing & Recruitment");
      }

      const savedPhone = window.sessionStorage.getItem(
        "w24_employer_contact_phone"
      );
      if (savedPhone) {
        setContactPhone(savedPhone);
      }
    }

    if (workDomain && workDomain.includes(".")) {
      setWebsiteUrl(`https://${workDomain}`);
    }
  }, [workDomain]);

  useEffect(() => {
    let active = true;
    void organizationsApi
      .listMine()
      .then((orgs) => {
        if (!active) return;
        const activeMembership = orgs.find((o) => o.status === "ACTIVE");
        if (activeMembership) {
          router.replace("/employer/dashboard");
          return;
        }
        setPendingInvites(orgs.filter((o) => o.status === "INVITED"));
        setCheckingOrgs(false);
      })
      .catch(() => {
        if (active) setCheckingOrgs(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleAcceptInvite = async (orgId: string) => {
    setErrorMessage(null);
    setAcceptingOrgId(orgId);
    try {
      await organizationsApi.acceptInvite(orgId);
      router.replace("/employer/dashboard");
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Could not accept the team invitation."
      );
      setAcceptingOrgId(null);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (legalName.trim().length < 2) {
      setErrorMessage("Please enter your registered company legal name.");
      return;
    }

    if (
      websiteUrl.trim() &&
      !websiteUrl.trim().startsWith("http://") &&
      !websiteUrl.trim().startsWith("https://")
    ) {
      setErrorMessage("Website URL must start with https:// or http://");
      return;
    }

    setStep(2);
  };

  const submitOrganization = async (skipStatutory: boolean) => {
    setErrorMessage(null);

    const trimmedAbout = about.trim();
    const enrichedAbout =
      contactPhone && !trimmedAbout.includes(contactPhone)
        ? trimmedAbout
          ? `${trimmedAbout}\n\nRecruiter Contact: ${contactPhone}`
          : `Recruiter Contact: ${contactPhone}`
        : trimmedAbout || null;

    const parsed = organizationCreateSchema.safeParse({
      legal_name: legalName,
      brand_name: brandName || null,
      website_url: websiteUrl || null,
      industry: industry || null,
      company_size: companySize,
      headquarters_city: headquartersCity || null,
      about: enrichedAbout,
      gstin: skipStatutory ? "" : gstin || "",
      cin: skipStatutory ? "" : cin || "",
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ||
          "Please check your company details and try again."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await organizationsApi.create({
        legal_name: parsed.data.legal_name,
        brand_name: parsed.data.brand_name,
        website_url: parsed.data.website_url,
        industry: parsed.data.industry,
        company_size: parsed.data.company_size,
        headquarters_city: parsed.data.headquarters_city,
        about: parsed.data.about,
        gstin: skipStatutory ? null : parsed.data.gstin || null,
        cin: skipStatutory ? null : parsed.data.cin || null,
      });

      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("w24_employer_hiring_type");
        window.sessionStorage.removeItem("w24_employer_contact_phone");
      }
      router.replace("/employer/dashboard");
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to create company workspace right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkingOrgs) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center text-xs font-bold text-[#526071]">
        Checking your company workspace...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
        >
          {errorMessage}
        </div>
      )}

      {/* Pending Team Invitations Banner */}
      {pendingInvites.length > 0 && (
        <section className="rounded-2xl border-2 border-[#D99B26] bg-[#FFFFFF] p-6 sm:p-7">
          <span className="inline-block rounded border border-[#D99B26] bg-[#FDF8EC] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
            TEAM INVITATION FOUND
          </span>
          <h2 className="mt-2 font-heading text-lg font-extrabold text-[#031233] sm:text-xl">
            Join Your Company&apos;s Existing Workspace
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#526071]">
            Your colleague has already invited{" "}
            <strong className="text-[#031233]">{user?.email}</strong> to join
            their hiring workspace on Works24.
          </p>

          <div className="mt-4 space-y-3">
            {pendingInvites.map((inv) => (
              <div
                key={inv.membership_id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-heading text-base font-extrabold text-[#031233]">
                    {inv.org.brand_name || inv.org.legal_name}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#526071]">
                    Domain:{" "}
                    <span className="font-mono font-bold text-[#031233]">
                      @{inv.org.domain}
                    </span>{" "}
                    &bull; Role:{" "}
                    <span className="font-bold text-[#062463]">
                      {inv.role.replace("_", " ")}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleAcceptInvite(inv.org.id)}
                  disabled={acceptingOrgId === inv.org.id}
                  className="h-11 shrink-0 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {acceptingOrgId === inv.org.id
                    ? "Joining Workspace..."
                    : "Accept & Enter Dashboard"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Split 2-Column Visual Onboarding Container */}
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] lg:grid-cols-12">
        {/* Left Visual & Milestone Showcase (5 Cols) */}
        <aside className="flex flex-col justify-between border-b border-[#DCD7C9] bg-[#FAF9F6] p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded border border-[#062463] bg-[#EEF3FB] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#062463]">
                COMPANY WORKSPACE SETUP
              </span>
              {workDomain && (
                <span className="font-mono text-[11px] font-bold text-[#526071]">
                  @{workDomain}
                </span>
              )}
            </div>

            <h2 className="mt-4 font-heading text-xl font-extrabold leading-snug text-[#031233] sm:text-2xl">
              One workspace for your entire hiring team.
            </h2>

            <p className="mt-1.5 text-xs leading-relaxed text-[#526071]">
              Set up your company details now and enter your recruiter dashboard
              immediately—you can add GSTIN or CIN verification anytime later.
            </p>

            {/* Custom Works24 Hiring Illustration (/images/image.png) */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-3">
              <img
                src="/images/image.png"
                alt="Works24 Employer Hiring & Candidate Discovery Workspace"
                className="mx-auto h-auto w-full max-w-[380px] object-contain"
              />
            </div>
          </div>

          {/* 3-Step Setup Progress Checklist */}
          <div className="mt-6 space-y-2.5 border-t border-[#DCD7C9] pt-5 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#059669] font-mono text-[10px] font-extrabold text-[#FFFFFF]">
                ✓
              </span>
              <span className="font-bold text-[#031233]">
                Work email verified ({user?.email})
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-extrabold ${
                  step === 2
                    ? "bg-[#059669] text-[#FFFFFF]"
                    : "bg-[#062463] text-[#FFFFFF]"
                }`}
              >
                {step === 2 ? "✓" : "2"}
              </span>
              <span className="font-bold text-[#031233]">
                Company profile &amp; headquarters
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-extrabold ${
                  step === 2
                    ? "bg-[#062463] text-[#FFFFFF]"
                    : "border border-[#DCD7C9] bg-[#FFFFFF] text-[#526071]"
                }`}
              >
                3
              </span>
              <span className="font-medium text-[#526071]">
                Optional GSTIN / CIN (skip or verify anytime)
              </span>
            </div>
          </div>
        </aside>

        {/* Right Interactive Setup Form (7 Cols) */}
        <section className="flex flex-col justify-between lg:col-span-7">
          <div>
            {/* Solid Royal Navy Step Banner */}
            <div className="bg-[#031233] px-6 py-5 text-[#FFFFFF] sm:px-8">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded border border-[#D99B26] bg-[#062463] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#F4C95D]">
                  STEP {step} OF 2
                </span>
                <span className="text-[11px] font-semibold text-[#CBD5E1]">
                  {step === 1 ? "Takes ~30 seconds" : "Optional — Skippable"}
                </span>
              </div>

              <h1 className="mt-2 font-heading text-xl font-extrabold sm:text-2xl">
                {step === 1
                  ? "Tell Us About Your Company"
                  : "Business Verification (Optional)"}
              </h1>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                {step === 1
                  ? "This information appears on your company profile and job postings."
                  : "Add your GSTIN or MCA CIN now, or skip and go straight to your dashboard."}
              </p>
            </div>

            {step === 1 ? (
              <form onSubmit={handleNextStep} className="space-y-4 p-6 sm:p-8">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Registered Legal Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      placeholder="e.g. Acme Technologies Pvt. Ltd."
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Brand / Display Name (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="e.g. Acme Tech"
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Industry
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      placeholder="e.g. FinTech, Software"
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Company Size
                    </label>
                    <select
                      value={companySize}
                      onChange={(e) =>
                        setCompanySize(e.target.value as CompanySizeOption)
                      }
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-base sm:text-xs font-bold text-[#031233] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none cursor-pointer"
                    >
                      {COMPANY_SIZE_OPTIONS.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz} employees
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Headquarters City
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={headquartersCity}
                      onChange={(e) => setHeadquartersCity(e.target.value)}
                      placeholder="e.g. Bengaluru"
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    Official Website URL
                  </label>
                  <input
                    type="url"
                    maxLength={300}
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourcompany.com"
                    className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B192C]">
                    About Your Company (Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={3000}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    placeholder="Share what your team builds and why candidates love working here..."
                    className="mt-1 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5 text-base sm:text-sm focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end border-t border-[#DCD7C9] pt-4">
                  <button
                    type="submit"
                    className="h-11 rounded-xl bg-[#062463] px-7 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
                  >
                    Next: Verification (Optional) &rarr;
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitOrganization(false);
                }}
                className="space-y-5 p-6 sm:p-8"
              >
                <div className="rounded-xl border border-[#D99B26] bg-[#FDF8EC] p-4 text-xs leading-relaxed text-[#78350F]">
                  <strong>Optional Step:</strong> You can enter your 15-digit{" "}
                  <strong>GSTIN</strong> or 21-digit <strong>MCA CIN</strong>{" "}
                  now for faster verification, or click{" "}
                  <strong>&ldquo;Skip for Now &amp; Enter Dashboard&rdquo;</strong>{" "}
                  to explore your workspace right away.
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Indian GSTIN (Optional — 15 chars)
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={gstin}
                      onChange={(e) =>
                        setGstin(normalizeGstinInput(e.target.value))
                      }
                      placeholder="27AABCU9603R1ZM"
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 font-mono text-sm uppercase focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <p className="mt-1 font-mono text-[10px] text-[#526071]">
                      {gstin.length}/15 characters
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0B192C]">
                      MCA CIN (Optional — 21 chars)
                    </label>
                    <input
                      type="text"
                      maxLength={21}
                      value={cin}
                      onChange={(e) => setCin(normalizeCinInput(e.target.value))}
                      placeholder="U72900DL2020PTC365432"
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 font-mono text-sm uppercase focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <p className="mt-1 font-mono text-[10px] text-[#526071]">
                      {cin.length}/21 characters
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse justify-between gap-3 border-t border-[#DCD7C9] pt-5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={isSubmitting}
                    className="h-11 rounded-xl border border-[#DCD7C9] px-5 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
                  >
                    &larr; Back
                  </button>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void submitOrganization(true)}
                      className="h-11 rounded-xl border border-[#062463] bg-[#FFFFFF] px-5 text-xs font-bold text-[#062463] hover:bg-[#EEF3FB] disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmitting
                        ? "Entering..."
                        : "Skip for Now & Enter Dashboard"}
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="h-11 rounded-xl bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmitting
                        ? "Saving..."
                        : "Save & Enter Dashboard"}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          <div className="border-t border-[#DCD7C9] bg-[#FAF9F6] px-6 py-3.5 text-right text-xs text-[#526071] sm:px-8">
            Need help with company setup?{" "}
            <Link
              href="/contact"
              className="font-bold text-[#062463] underline"
            >
              Contact Employer Support
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}