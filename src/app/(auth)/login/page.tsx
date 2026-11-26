"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { ForgotPasswordModal } from "@/components/auth/ForgotPasswordModal";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {
  passwordLoginSchema,
  sendOTPSchema,
  verifyOTPSchema,
} from "@/lib/validators/auth";
import { useAuth } from "@/hooks/useAuth";
import { resolvePostAuthDestination } from "@/lib/auth/post-auth-redirect";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const modeParam = searchParams.get("mode");

  const { verifyOtpAndSignIn, loginWithPassword } = useAuth();

  const [authMethod, setAuthMethod] = useState<"PASSWORD" | "OTP">(
    modeParam === "otp" ? "OTP" : "PASSWORD"
  );
  const [otpStep, setOtpStep] = useState<"EMAIL" | "VERIFY">("EMAIL");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = passwordLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ||
          "Please enter a valid email address and password."
      );
      return;
    }

    setIsBusy(true);
    try {
      const user = await loginWithPassword(parsed.data);
      const destination = await resolvePostAuthDestination(user, {
        isNewRegistration: false,
        requestedRedirect: redirectParam,
      });
      router.replace(destination);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.detail : "Invalid email or password."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDispatchOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = sendOTPSchema.safeParse({
      email,
      purpose: "LOGIN",
      intended_persona: "CANDIDATE",
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Please enter a valid email address."
      );
      return;
    }

    setIsBusy(true);
    try {
      const res = await authApi.sendOtp(parsed.data);
      setEmail(parsed.data.email);
      setOtpStep("VERIFY");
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
      setIsBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = verifyOTPSchema.safeParse({
      email,
      otp,
      purpose: "LOGIN",
      intended_persona: "CANDIDATE",
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ||
          "Enter the 6-digit verification code."
      );
      return;
    }

    setIsBusy(true);
    try {
      const user = await verifyOtpAndSignIn(parsed.data);
      const destination = await resolvePostAuthDestination(user, {
        isNewRegistration: false,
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
      setIsBusy(false);
    }
  };

  const registerHref = redirectParam
    ? `/register?redirect=${encodeURIComponent(redirectParam)}`
    : "/register";

  const isAdminMode = modeParam === "admin";

  return (
    <>
      <div className="mx-auto w-full max-w-[440px] rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-6 shadow-sm sm:p-9">
        {/* Header */}
        <div>
          {isAdminMode && (
            <span className="mb-2 inline-block rounded-md border border-[#D99B26] bg-[#FDF8EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9E6B11]">
              Administrative Access
            </span>
          )}
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#031233]">
            Sign In
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#526071] sm:text-sm">
            Enter your email and password or sign in with a one-time code.
          </p>
        </div>

        {/* Solid Segmented Auth Method Switcher */}
        <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-1">
          <button
            type="button"
            onClick={() => {
              setAuthMethod("PASSWORD");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`h-9 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              authMethod === "PASSWORD"
                ? "bg-[#062463] text-[#FFFFFF]"
                : "bg-transparent text-[#526071] hover:text-[#031233]"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMethod("OTP");
              setOtpStep("EMAIL");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`h-9 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              authMethod === "OTP"
                ? "bg-[#062463] text-[#FFFFFF]"
                : "bg-transparent text-[#526071] hover:text-[#031233]"
            }`}
          >
            Email OTP
          </button>
        </div>

        {/* Solid Status Alerts */}
        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#991B1B]"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mt-5 rounded-lg border border-[#062463] bg-[#EEF3FB] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#062463]">
            {infoMsg}
          </div>
        )}

        {/* Password Sign-In Form */}
        {authMethod === "PASSWORD" ? (
          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="w24-login-email"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Email Address
              </label>
              <input
                id="w24-login-email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="w24-login-password"
                  className="block text-xs font-bold text-[#0B192C]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-bold text-[#062463] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              <div className="relative">
                <input
                  id="w24-login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 pr-16 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#062463] hover:underline cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="h-11 w-full rounded-lg bg-[#062463] px-4 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer"
            >
              {isBusy ? "Signing In..." : "Sign In"}
            </button>
          </form>
        ) : otpStep === "EMAIL" ? (
          /* Email OTP Step 1: Request Code */
          <form onSubmit={handleDispatchOtp} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="w24-login-otp-email"
                className="mb-1.5 block text-xs font-bold text-[#0B192C]"
              >
                Email Address
              </label>
              <input
                id="w24-login-otp-email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-11 w-full rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-[#94A3B8] transition-colors focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="h-11 w-full rounded-lg bg-[#062463] px-4 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer"
            >
              {isBusy ? "Sending Code..." : "Send 6-Digit OTP"}
            </button>
          </form>
        ) : (
          /* Email OTP Step 2: Verify Code */
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
              <span className="truncate font-bold text-[#031233]">{email}</span>
              <button
                type="button"
                onClick={() => {
                  setOtpStep("EMAIL");
                  setOtp("");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="shrink-0 font-bold text-[#062463] hover:underline cursor-pointer"
              >
                Change
              </button>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-[#0B192C]">
                Enter 6-Digit Verification Code
              </label>
              <OtpCodeInput
                value={otp}
                onChange={setOtp}
                disabled={isBusy}
              />
            </div>

            <button
              type="submit"
              disabled={isBusy || otp.length !== 6}
              className="h-11 w-full rounded-lg bg-[#062463] px-4 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer"
            >
              {isBusy ? "Verifying..." : "Verify & Sign In"}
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
                  disabled={isBusy}
                  onClick={handleDispatchOtp}
                  className="font-bold text-[#062463] hover:underline cursor-pointer"
                >
                  Resend Code
                </button>
              )}
            </div>
          </form>
        )}

        {/* Solid Bottom Registration Bar */}
        <div className="mt-7 flex flex-col items-center justify-between gap-2 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-4 py-3 text-center sm:flex-row sm:text-left">
          <span className="text-xs font-medium text-[#526071]">
            New to Works24?
          </span>
          <Link
            href={registerHref}
            className="inline-flex h-8 items-center justify-center rounded-md bg-[#D99B26] px-4 text-xs font-bold text-[#031233] transition-colors hover:bg-[#C48418]"
          >
            Register Free
          </Link>
        </div>
      </div>

      {/* Inline Password Recovery Modal */}
      <ForgotPasswordModal
        isOpen={forgotOpen}
        initialEmail={email}
        onClose={() => setForgotOpen(false)}
        onSuccess={(user) => {
          setForgotOpen(false);
          void resolvePostAuthDestination(user, {
            isNewRegistration: false,
            requestedRedirect: redirectParam,
          }).then((dest) => {
            router.replace(dest);
          });
        }}
      />
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[440px] rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-9 text-center text-xs font-semibold text-[#526071]">
          Loading...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}