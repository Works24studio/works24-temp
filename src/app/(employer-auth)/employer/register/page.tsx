"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { organizationsApi } from "@/lib/api/organizations";
import {
  corporateWorkEmailSchema,
  extractEmailDomain,
  isCorporateEmail,
} from "@/lib/validators/organizations";
import { useAuth } from "@/hooks/useAuth";

type HiringEntityType = "COMPANY" | "CONSULTANCY";

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

function EmployerRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyOtpAndSignIn } = useAuth();

  const [hiringFor, setHiringFor] = useState<HiringEntityType>("COMPANY");
  const [step, setStep] = useState<"DETAILS" | "OTP">("DETAILS");

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [cooldownSec, setCooldownSec] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) {
      setWorkEmail(emailParam.trim().toLowerCase());
    }
  }, [searchParams]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const emailDomain = extractEmailDomain(workEmail);
  const showDomainWarning =
    workEmail.includes("@") &&
    emailDomain.includes(".") &&
    !isCorporateEmail(workEmail);

  const handleMobileChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, 10);
    setMobileNumber(digitsOnly);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (!INDIAN_MOBILE_REGEX.test(mobileNumber)) {
      setErrorMessage(
        "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
      );
      return;
    }

    const emailValidation = corporateWorkEmailSchema.safeParse(workEmail);
    if (!emailValidation.success) {
      setErrorMessage(
        emailValidation.error.issues[0]?.message ||
          "Please enter a valid company email address."
      );
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Create a password with at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Both passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.sendOtp({
        email: emailValidation.data,
        purpose: "REGISTER",
        intended_persona: "EMPLOYER",
      });

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("w24_employer_hiring_type", hiringFor);
        window.sessionStorage.setItem(
          "w24_employer_contact_phone",
          `+91 ${mobileNumber}`
        );
      }

      setStep("OTP");
      setOtp("");
      setCooldownSec(60);
      setInfoMessage(
        `We sent a 6-digit verification code to ${emailValidation.data}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to send verification code. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldownSec > 0 || isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await authApi.sendOtp({
        email: workEmail.trim().toLowerCase(),
        purpose: "REGISTER",
        intended_persona: "EMPLOYER",
      });
      setCooldownSec(60);
      setInfoMessage("A new 6-digit code has been sent to your work email.");
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Could not resend code. Please wait a moment."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!/^\d{6}$/.test(otp)) {
      setErrorMessage("Enter the 6-digit code sent to your work email.");
      return;
    }

    setIsSubmitting(true);
    try {
      await verifyOtpAndSignIn({
        email: workEmail.trim().toLowerCase(),
        otp,
        purpose: "REGISTER",
        intended_persona: "EMPLOYER",
        full_name: fullName.trim(),
        new_password: password,
      });

      const orgs = await organizationsApi.listMine();
      const hasActiveOrg = orgs.some((item) => item.status === "ACTIVE");
      router.replace(
        hasActiveOrg ? "/employer/dashboard" : "/onboarding/employer"
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Verification failed. Check the code and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] lg:grid-cols-12">
      {/* Left Executive Trust Panel */}
      <section className="flex flex-col justify-between bg-[#031233] p-6 text-[#FFFFFF] sm:p-10 lg:col-span-5">
        <div>
          <span className="inline-block rounded border border-[#D99B26] bg-[#062463] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#F4C95D]">
            EMPLOYER &amp; RECRUITER PORTAL
          </span>

          <h1 className="mt-5 font-heading text-2xl font-extrabold leading-tight text-[#FFFFFF] sm:text-3xl">
            Hire verified talent across India—full-time or on-demand.
          </h1>

          <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
            Create your company workspace with your official work email, add
            your company profile, and start hiring in minutes.
          </p>

          <ul className="mt-7 space-y-4 border-t border-[#1E3A7A] pt-6 text-xs sm:text-[13px]">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-mono font-extrabold text-[#F4C95D]">
                01
              </span>
              <div>
                <p className="font-bold text-[#FFFFFF]">
                  Domain-Protected Company Workspace
                </p>
                <p className="mt-0.5 text-[#CBD5E1]">
                  Invite recruiters, hiring managers, and finance teammates
                  under one verified company domain.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-mono font-extrabold text-[#F4C95D]">
                02
              </span>
              <div>
                <p className="font-bold text-[#FFFFFF]">
                  Direct Candidate Search &amp; Verified Resumes
                </p>
                <p className="mt-0.5 text-[#CBD5E1]">
                  Filter active candidates by skills, notice period, and
                  accessible Google Drive CVs.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-mono font-extrabold text-[#F4C95D]">
                03
              </span>
              <div>
                <p className="font-bold text-[#FFFFFF]">
                  Full-Time Jobs + Immediate Freelance Sprints
                </p>
                <p className="mt-0.5 text-[#CBD5E1]">
                  Manage permanent roles and project sprints from a single
                  hiring pipeline.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div className="mt-8 border-t border-[#1E3A7A] pt-5 text-xs text-[#CBD5E1]">
          Looking for a job instead?{" "}
          <Link
            href="/register"
            className="font-bold text-[#F4C95D] underline underline-offset-4 hover:text-[#FFFFFF]"
          >
            Go to Job Seeker Registration &rarr;
          </Link>
        </div>
      </section>

      {/* Right Registration Form Panel */}
      <section className="p-6 sm:p-10 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD7C9] pb-4">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-[#031233] sm:text-2xl">
              {step === "DETAILS"
                ? "Create Employer Account"
                : "Verify Your Work Email"}
            </h2>
            <p className="mt-1 text-xs font-medium text-[#526071]">
              {step === "DETAILS"
                ? "Step 1 of 2 — Official corporate email & mobile required"
                : "Step 2 of 2 — Enter the 6-digit code sent to your inbox"}
            </p>
          </div>

          <Link
            href="/employer/login"
            className="text-xs font-bold text-[#062463] underline decoration-[#D99B26] underline-offset-4 hover:text-[#9E6B11]"
          >
            Already registered? Sign In
          </Link>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-[#059669] bg-[#ECFDF5] px-4 py-3 text-xs font-bold text-[#065F46]"
          >
            {infoMessage}
          </div>
        )}

        {step === "DETAILS" ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            {/* Hiring For Selector */}
            <div>
              <span className="block text-xs font-bold text-[#0B192C]">
                Hiring For
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setHiringFor("COMPANY")}
                  className={`h-11 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer ${
                    hiringFor === "COMPANY"
                      ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                      : "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233] hover:border-[#062463]"
                  }`}
                >
                  Your Company
                </button>
                <button
                  type="button"
                  onClick={() => setHiringFor("CONSULTANCY")}
                  className={`h-11 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer ${
                    hiringFor === "CONSULTANCY"
                      ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                      : "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233] hover:border-[#062463]"
                  }`}
                >
                  Recruitment Consultancy
                </button>
              </div>
            </div>

            {/* Full Name & Mobile Number */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="emp-reg-name"
                  className="block text-xs font-bold text-[#0B192C]"
                >
                  Your Full Name *
                </label>
                <input
                  id="emp-reg-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ananya Verma"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-reg-mobile"
                  className="block text-xs font-bold text-[#0B192C]"
                >
                  Mobile Number *
                </label>
                <div className="mt-1 flex h-11 overflow-hidden rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] focus-within:border-[#062463] focus-within:bg-[#FFFFFF]">
                  <span className="flex items-center border-r border-[#DCD7C9] bg-[#F3F1EC] px-3 font-mono text-xs font-bold text-[#031233]">
                    +91
                  </span>
                  <input
                    id="emp-reg-mobile"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    autoComplete="tel-national"
                    value={mobileNumber}
                    onChange={(e) => handleMobileChange(e.target.value)}
                    placeholder="9876543210"
                    className="tabular-figures w-full bg-transparent px-3 text-base sm:text-sm text-[#0B192C] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Official Work Email */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="emp-reg-email"
                  className="block text-xs font-bold text-[#0B192C]"
                >
                  Official Work Email *
                </label>
                {emailDomain && emailDomain.includes(".") && !showDomainWarning && (
                  <span className="rounded border border-[#059669] bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] font-bold text-[#065F46]">
                    Domain: @{emailDomain}
                  </span>
                )}
              </div>
              <input
                id="emp-reg-email"
                type="email"
                required
                autoComplete="email"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="ananya@yourcompany.com"
                className={`mt-1 h-11 w-full rounded-xl border px-3.5 text-base sm:text-sm text-[#0B192C] focus:outline-none ${
                  showDomainWarning
                    ? "border-[#DC2626] bg-[#FEF2F2]"
                    : "border-[#DCD7C9] bg-[#FAF9F6] focus:border-[#062463] focus:bg-[#FFFFFF]"
                }`}
              />
              {showDomainWarning ? (
                <p className="mt-1.5 text-[11px] font-bold text-[#991B1B]">
                  Personal email addresses (@{emailDomain}) cannot create
                  employer accounts. Use your official company email.
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[#526071]">
                  Your company workspace is automatically linked to your work
                  email domain.
                </p>
              )}
            </div>

            {/* Password & Repeat Password */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="emp-reg-pass"
                    className="block text-xs font-bold text-[#0B192C]"
                  >
                    Create Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-[11px] font-bold text-[#062463] hover:underline cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  id="emp-reg-pass"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-reg-confirm"
                  className="block text-xs font-bold text-[#0B192C]"
                >
                  Repeat Password *
                </label>
                <input
                  id="emp-reg-confirm"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || showDomainWarning}
              className="mt-2 h-12 w-full rounded-xl bg-[#062463] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? "Sending Verification Code..."
                : "Verify Work Email & Continue"}
            </button>

            <p className="text-center text-[11px] leading-relaxed text-[#526071]">
              By creating an employer account, you agree to Works24&apos;s{" "}
              <Link href="/terms" className="font-bold text-[#062463] underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/verification-policy"
                className="font-bold text-[#062463] underline"
              >
                Employer Verification Policy
              </Link>
              .
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndContinue} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#0B192C]">
                Enter 6-Digit Verification Code
              </label>
              <div className="mt-2.5">
                <OtpCodeInput
                  value={otp}
                  onChange={setOtp}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || otp.length !== 6}
              className="h-12 w-full rounded-xl bg-[#062463] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? "Creating Employer Account..."
                : "Confirm & Set Up Company"}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCD7C9] pt-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep("DETAILS");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className="font-bold text-[#526071] hover:text-[#031233] cursor-pointer"
              >
                &larr; Change work email
              </button>

              <button
                type="button"
                onClick={() => void handleResendOtp()}
                disabled={cooldownSec > 0 || isSubmitting}
                className="font-bold text-[#062463] disabled:text-[#526071] cursor-pointer"
              >
                {cooldownSec > 0
                  ? `Resend code in ${cooldownSec}s`
                  : "Resend verification code"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default function EmployerRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center text-xs font-bold text-[#526071]">
          Loading Employer Registration...
        </div>
      }
    >
      <EmployerRegisterContent />
    </Suspense>
  );
}