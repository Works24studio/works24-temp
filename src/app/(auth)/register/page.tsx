"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { sendOTPSchema, verifyOTPSchema } from "@/lib/validators/auth";
import { useAuth } from "@/hooks/useAuth";
import { resolvePostAuthDestination } from "@/lib/auth/post-auth-redirect";

const CANDIDATE_HIGHLIGHTS = [
  "Build one verified profile and get discovered by top hiring teams.",
  "Apply in one click to full-time, hybrid, and remote roles across India.",
  "Track every stage of your application in real time with zero guesswork.",
  "Block your current employer domain so your job search stays private.",
];

const PHONE_REGEX = /^[6-9]\d{9}$/;

function CandidateRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");

  const { verifyOtpAndSignIn } = useAuth();

  const [step, setStep] = useState<"DETAILS" | "VERIFY">("DETAILS");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  const [whatsappUpdates, setWhatsappUpdates] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const cleanedPhone = phone.replace(/\D/g, "");
  const isPhoneInvalid = cleanedPhone.length > 0 && !PHONE_REGEX.test(cleanedPhone);
  const passwordsMismatch =
    repeatPassword.length > 0 && password !== repeatPassword;

  const handleDispatchOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!PHONE_REGEX.test(cleanedPhone)) {
      setErrorMsg("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    if (password.length > 128) {
      setErrorMsg("Password cannot exceed 128 characters.");
      return;
    }

    if (password !== repeatPassword) {
      setErrorMsg("Password and Repeat Password do not match.");
      return;
    }

    if (!acceptedTerms) {
      setErrorMsg(
        "Please accept the Works24 Terms & Conditions and Privacy Policy to continue."
      );
      return;
    }

    const parsed = sendOTPSchema.safeParse({
      email,
      purpose: "REGISTER",
      intended_persona: "CANDIDATE",
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Please enter a valid email address."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authApi.sendOtp(parsed.data);
      setEmail(parsed.data.email);
      setStep("VERIFY");
      setOtp("");
      setResendCooldown(60);
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.detail
          : "Unable to send verification code. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = verifyOTPSchema.safeParse({
      email,
      otp,
      purpose: "REGISTER",
      intended_persona: "CANDIDATE",
      full_name: fullName.trim(),
      new_password: password,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Enter the 6-digit verification code."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await verifyOtpAndSignIn({
        email: parsed.data.email,
        otp: parsed.data.otp,
        purpose: "REGISTER",
        intended_persona: "CANDIDATE",
        full_name: fullName.trim(),
        new_password: password,
      });

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "w24_pending_candidate_phone",
          `+91${cleanedPhone}`
        );
        window.sessionStorage.setItem(
          "w24_whatsapp_opt_in",
          whatsappUpdates ? "1" : "0"
        );
      }

      const destination = await resolvePostAuthDestination(user, {
        isNewRegistration: true,
        requestedRedirect: redirectParam,
      });
      router.replace(destination);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.detail
          : "Invalid or expired verification code."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
      {/* Left Value Panel (Desktop) */}
      <aside className="hidden rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-7 lg:col-span-4 lg:block">
        <span className="inline-block rounded-md border border-[#D99B26] bg-[#FDF8EC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#9E6B11]">
          Candidate Account
        </span>

        <h2 className="mt-4 font-heading text-lg font-bold leading-snug text-[#031233]">
          Why create a Works24 profile?
        </h2>

        <ul className="mt-5 space-y-3.5">
          {CANDIDATE_HIGHLIGHTS.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 text-xs leading-relaxed text-[#475569]"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-[#062463] text-[10px] font-bold text-[#FFFFFF]">
                &#10003;
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-7 border-t border-[#DCD7C9] pt-5">
          <p className="text-xs font-medium text-[#526071]">
            Hiring for your company?{" "}
            <Link
              href="/organizations"
              className="font-bold text-[#062463] hover:underline"
            >
              Go to Employer Portal
            </Link>
          </p>
        </div>
      </aside>

      {/* Right Main Registration Card */}
      <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-6 shadow-sm sm:p-9 lg:col-span-8">
        <div>
          <span className="inline-block rounded-md bg-[#EEF3FB] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#062463] lg:hidden">
            Candidate Registration
          </span>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-[#031233] lg:mt-0">
            Create your Candidate profile
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#526071] sm:text-sm">
            Enter your details below to search and apply to verified roles across India.
          </p>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold leading-relaxed text-[#991B1B]"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mt-5 rounded-lg border border-[#062463] bg-[#EEF3FB] px-4 py-3 text-xs font-semibold leading-relaxed text-[#062463]">
            {infoMsg}
          </div>
        )}

        {step === "DETAILS" ? (
          <form onSubmit={handleDispatchOtp} className="mt-6 space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="w24-reg-fullname"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="w24-reg-fullname"
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            {/* Mobile Number & Email Address */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="w24-reg-phone"
                  className="mb-1.5 block text-xs font-bold text-[#0B192C]"
                >
                  Mobile Number <span className="text-[#DC2626]">*</span>
                </label>
                <div
                  className={`flex h-11 w-full overflow-hidden rounded-lg border bg-[#FAF9F6] transition-colors focus-within:bg-[#FFFFFF] ${
                    isPhoneInvalid
                      ? "border-[#DC2626]"
                      : "border-[#DCD7C9] focus-within:border-[#062463]"
                  }`}
                >
                  <span className="flex shrink-0 items-center border-r border-[#DCD7C9] bg-[#F3F1EC] px-3 font-mono text-xs font-bold text-[#031233]">
                    +91
                  </span>
                  <input
                    id="w24-reg-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    autoComplete="tel-national"
                    value={cleanedPhone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="9876543210"
                    className="h-full w-full min-w-0 bg-transparent px-3 font-mono text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                </div>
                {isPhoneInvalid ? (
                  <p className="mt-1 text-[11px] font-semibold text-[#DC2626]">
                    Enter a valid 10-digit Indian mobile number.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#526071]">
                    Recruiters contact you on this number
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="w24-reg-email"
                  className="mb-1.5 block text-xs font-bold text-[#0B192C]"
                >
                  Email Address <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="w24-reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#526071]">
                  We&apos;ll send a 6-digit verification code here
                </p>
              </div>
            </div>

            {/* Create Password & Repeat Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B192C]">
                  Create Password <span className="text-[#DC2626]">*</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="text-xs font-bold text-[#062463] hover:underline cursor-pointer"
                >
                  {showPasswords ? "Hide Passwords" : "Show Passwords"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="w24-reg-password" className="sr-only">
                    Create Password
                  </label>
                  <input
                    id="w24-reg-password"
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="w24-reg-repeat-password" className="sr-only">
                    Repeat Password
                  </label>
                  <input
                    id="w24-reg-repeat-password"
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={repeatPassword}
                    onChange={(e) => setRepeatPassword(e.target.value)}
                    placeholder="Repeat password"
                    className={`h-11 w-full rounded-lg border bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:bg-[#FFFFFF] focus:outline-none ${
                      passwordsMismatch
                        ? "border-[#DC2626]"
                        : "border-[#DCD7C9] focus:border-[#062463]"
                    }`}
                  />
                </div>
              </div>

              {passwordsMismatch ? (
                <p className="mt-1 text-[11px] font-semibold text-[#DC2626]">
                  Passwords do not match.
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[#526071]">
                  Use at least 8 characters with letters and numbers
                </p>
              )}
            </div>

            {/* Checkboxes: WhatsApp Updates + Terms & Privacy */}
            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-start gap-2.5 select-none">
                <input
                  type="checkbox"
                  checked={whatsappUpdates}
                  onChange={(e) => setWhatsappUpdates(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded-sm border-[#DCD7C9] accent-[#062463] cursor-pointer"
                />
                <span className="text-xs leading-relaxed text-[#475569]">
                  Send me job alerts, interview updates, and career updates on{" "}
                  <span className="font-bold text-[#031233]">WhatsApp</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 select-none">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded-sm border-[#DCD7C9] accent-[#062463] cursor-pointer"
                />
                <span className="text-xs leading-relaxed text-[#475569]">
                  I agree to the Works24{" "}
                  <Link
                    href="/terms"
                    className="font-bold text-[#062463] hover:underline"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-bold text-[#062463] hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  . <span className="text-[#DC2626]">*</span>
                </span>
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  isPhoneInvalid ||
                  passwordsMismatch ||
                  !acceptedTerms
                }
                className="h-11 w-full rounded-lg bg-[#062463] px-7 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer sm:w-auto sm:min-w-[220px]"
              >
                {isSubmitting ? "Sending OTP..." : "Register Now"}
              </button>
            </div>
          </form>
        ) : (
          /* Step 2: Email OTP Verification */
          <form onSubmit={handleVerifyAndCreate} className="mt-6 space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-4 py-3 text-xs">
              <div className="min-w-0">
                <p className="truncate font-bold text-[#031233]">{fullName}</p>
                <p className="truncate text-[#526071]">
                  {email} &bull; +91 {cleanedPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep("DETAILS");
                  setOtp("");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="shrink-0 rounded-md border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#062463] transition-colors hover:border-[#062463] cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-[#0B192C]">
                Enter 6-Digit Email Verification Code
              </label>
              <OtpCodeInput
                value={otp}
                onChange={setOtp}
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || otp.length !== 6}
              className="h-11 w-full rounded-lg bg-[#062463] px-7 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer sm:w-auto sm:min-w-[240px]"
            >
              {isSubmitting
                ? "Creating Account..."
                : "Verify & Complete Registration"}
            </button>

            <div className="flex items-center justify-between text-xs font-medium text-[#526071]">
              <span>Code expires in 5 minutes</span>
              {resendCooldown > 0 ? (
                <span className="font-mono font-bold tabular-nums text-[#031233]">
                  Resend in {resendCooldown}s
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDispatchOtp}
                  className="font-bold text-[#062463] hover:underline cursor-pointer"
                >
                  Resend Code
                </button>
              )}
            </div>
          </form>
        )}

        {/* Solid Bottom Login Bar */}
        <div className="mt-7 flex flex-col items-center justify-between gap-2 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-4 py-3 text-center sm:flex-row sm:text-left">
          <span className="text-xs font-medium text-[#526071]">
            Already have a Works24 account?
          </span>
          <Link
            href={
              redirectParam
                ? `/login?redirect=${encodeURIComponent(redirectParam)}`
                : "/login"
            }
            className="inline-flex h-8 items-center justify-center rounded-md bg-[#D99B26] px-4 text-xs font-bold text-[#031233] transition-colors hover:bg-[#C48418]"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-9 text-center text-xs font-semibold text-[#526071]">
          Loading...
        </div>
      }
    >
      <CandidateRegisterContent />
    </Suspense>
  );
}