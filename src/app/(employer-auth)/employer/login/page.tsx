"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { ForgotPasswordModal } from "@/components/auth/ForgotPasswordModal";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { organizationsApi } from "@/lib/api/organizations";
import { corporateWorkEmailSchema } from "@/lib/validators/organizations";
import { useAuth } from "@/hooks/useAuth";
import type { UserPublic } from "@/types/auth";

function EmployerLoginContent() {
  const router = useRouter();
  const { loginWithPassword, verifyOtpAndSignIn, switchPersona } = useAuth();

  const [authMethod, setAuthMethod] = useState<"PASSWORD" | "OTP">("PASSWORD");
  const [workEmail, setWorkEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [cooldownSec, setCooldownSec] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

const routeAfterEmployerSignIn = async (signedInUser: UserPublic) => {
    if (signedInUser.is_super_admin || signedInUser.active_persona === "ADMIN") {
      router.replace("/admin");
      return;
    }

    if (signedInUser.active_persona !== "EMPLOYER") {
      await switchPersona("EMPLOYER");
    }

    const orgs = await organizationsApi.listMine();
    const hasActiveOrg = orgs.some((item) => item.status === "ACTIVE");
    router.replace(
      hasActiveOrg ? "/employer/dashboard" : "/onboarding/employer"
    );
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const emailCheck = corporateWorkEmailSchema.safeParse(workEmail);
    if (!emailCheck.success) {
      setErrorMessage(
        emailCheck.error.issues[0]?.message ||
          "Please sign in with your official work email."
      );
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Enter your password (minimum 8 characters).");
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = await loginWithPassword({
        email: emailCheck.data,
        password,
      });
      await routeAfterEmployerSignIn(loggedInUser);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Invalid work email or password."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const emailCheck = corporateWorkEmailSchema.safeParse(workEmail);
    if (!emailCheck.success) {
      setErrorMessage(
        emailCheck.error.issues[0]?.message ||
          "Please enter a valid company email address."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.sendOtp({
        email: emailCheck.data,
        purpose: "LOGIN",
        intended_persona: "EMPLOYER",
      });
      setOtpSent(true);
      setOtp("");
      setCooldownSec(60);
      setInfoMessage(`6-digit sign-in code sent to ${emailCheck.data}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Could not send sign-in code right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!/^\d{6}$/.test(otp)) {
      setErrorMessage("Enter the 6-digit code sent to your work email.");
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = await verifyOtpAndSignIn({
        email: workEmail.trim().toLowerCase(),
        otp,
        purpose: "LOGIN",
        intended_persona: "EMPLOYER",
      });
      await routeAfterEmployerSignIn(loggedInUser);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Invalid or expired code. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] lg:grid-cols-12">
      {/* Left Brand Panel */}
      <section className="flex flex-col justify-between bg-[#031233] p-6 text-[#FFFFFF] sm:p-10 lg:col-span-5">
        <div>
          <span className="inline-block rounded border border-[#D99B26] bg-[#062463] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#F4C95D]">
            RECRUITER &amp; HIRING WORKSPACE
          </span>

          <h1 className="mt-5 font-heading text-2xl font-extrabold leading-tight text-[#FFFFFF] sm:text-3xl">
            Welcome back to Works24 for Employers.
          </h1>

          <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
            Sign in with your official work email to review applicants, manage
            interviews, and search verified candidates.
          </p>

          <div className="mt-7 rounded-xl border border-[#1E3A7A] bg-[#062463] p-4">
            <p className="text-xs font-extrabold text-[#F4C95D]">
              New company on Works24?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
              Register with your corporate email to create your company
              workspace and submit GSTIN/CIN verification.
            </p>
            <Link
              href="/employer/register"
              className="mt-3.5 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#D99B26] px-4 text-xs font-extrabold text-[#031233] transition-colors hover:bg-[#C48418]"
            >
              Register Your Company
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-[#1E3A7A] pt-5 text-xs text-[#CBD5E1]">
          Are you a job seeker?{" "}
          <Link
            href="/login"
            className="font-bold text-[#F4C95D] underline underline-offset-4 hover:text-[#FFFFFF]"
          >
            Sign in to Candidate Portal &rarr;
          </Link>
        </div>
      </section>

      {/* Right Sign-In Form Panel */}
      <section className="p-6 sm:p-10 lg:col-span-7">
        <div className="border-b border-[#DCD7C9] pb-4">
          <h2 className="font-heading text-xl font-extrabold text-[#031233] sm:text-2xl">
            Employer Sign In
          </h2>
          <p className="mt-1 text-xs font-medium text-[#526071]">
            Access your organization&apos;s hiring dashboard and applicant
            pipeline.
          </p>
        </div>

        {/* Auth Method Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-1">
          <button
            type="button"
            onClick={() => {
              setAuthMethod("PASSWORD");
              setErrorMessage(null);
              setInfoMessage(null);
            }}
            className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              authMethod === "PASSWORD"
                ? "bg-[#062463] text-[#FFFFFF]"
                : "text-[#526071] hover:text-[#031233]"
            }`}
          >
            Work Email &amp; Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMethod("OTP");
              setErrorMessage(null);
              setInfoMessage(null);
            }}
            className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              authMethod === "OTP"
                ? "bg-[#062463] text-[#FFFFFF]"
                : "text-[#526071] hover:text-[#031233]"
            }`}
          >
            Sign In with Email OTP
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#059669] bg-[#ECFDF5] px-4 py-3 text-xs font-bold text-[#065F46]"
          >
            {infoMessage}
          </div>
        )}

        {authMethod === "PASSWORD" ? (
          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="emp-login-email"
                className="block text-xs font-bold text-[#0B192C]"
              >
                Official Work Email
              </label>
              <input
                id="emp-login-email"
                type="email"
                required
                autoComplete="email"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="name@yourcompany.com"
                className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="emp-login-pass"
                  className="block text-xs font-bold text-[#0B192C]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-bold text-[#062463] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative mt-1">
                <input
                  id="emp-login-pass"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] pl-3.5 pr-16 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3 text-xs font-bold text-[#062463] cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full rounded-xl bg-[#062463] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? "Signing In..." : "Sign In to Employer Portal"}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendLoginOtp} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="emp-otp-email"
                className="block text-xs font-bold text-[#0B192C]"
              >
                Official Work Email
              </label>
              <input
                id="emp-otp-email"
                type="email"
                required
                autoComplete="email"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="name@yourcompany.com"
                className="mt-1 h-11 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full rounded-xl bg-[#062463] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? "Sending Code..." : "Send 6-Digit Sign-In Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyLoginOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0B192C]">
                Enter 6-Digit Code Sent to {workEmail}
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
              {isSubmitting ? "Verifying..." : "Verify & Sign In"}
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className="font-bold text-[#526071] hover:text-[#031233] cursor-pointer"
              >
                &larr; Change email
              </button>
              <span className="font-semibold text-[#526071]">
                {cooldownSec > 0 ? `Resend in ${cooldownSec}s` : ""}
              </span>
            </div>
          </form>
        )}

        <ForgotPasswordModal
          isOpen={forgotOpen}
          initialEmail={workEmail}
          onClose={() => setForgotOpen(false)}
          onSuccess={() => {
            setForgotOpen(false);
            setInfoMessage("Password updated. You can now sign in.");
          }}
        />
      </section>
    </div>
  );
}

export default function EmployerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center text-xs font-bold text-[#526071]">
          Loading Employer Sign In...
        </div>
      }
    >
      <EmployerLoginContent />
    </Suspense>
  );
}