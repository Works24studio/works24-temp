"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

interface QuickAuthModalProps {
  isOpen: boolean;
  listingTitle?: string;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function QuickAuthModal({
  isOpen,
  listingTitle,
  onClose,
  onAuthenticated,
}: QuickAuthModalProps) {
  const { verifyOtpAndSignIn, loginWithPassword } = useAuth();

  const [authMethod, setAuthMethod] = useState<"PASSWORD" | "OTP">("PASSWORD");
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
    if (isOpen) {
      setAuthMethod("PASSWORD");
      setOtpStep("EMAIL");
      setOtp("");
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !forgotOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, forgotOpen, onClose]);

  if (!isOpen) return null;

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = passwordLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Enter a valid email and password."
      );
      return;
    }

    setIsBusy(true);
    try {
      await loginWithPassword(parsed.data);
      onAuthenticated();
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
        parsed.error.issues[0]?.message || "Enter a valid email address."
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
          : "Unable to dispatch verification code."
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
        parsed.error.issues[0]?.message || "Enter the 6-digit verification code."
      );
      return;
    }

    setIsBusy(true);
    try {
      await verifyOtpAndSignIn(parsed.data);
      onAuthenticated();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.detail : "Invalid or expired code."
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="w24-candidate-login-title"
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#031233]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        onClick={onClose}
      >
        <div
          className="relative max-h-[92dvh] w-full max-w-[420px] overflow-y-auto rounded-t-2xl border border-[#E7E4DC] bg-white p-5 pb-7 shadow-[0_24px_56px_-14px_rgba(3,18,51,0.24)] sm:rounded-2xl sm:p-8"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Drag Handle */}
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E7E4DC] sm:hidden" />

          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="w24-candidate-login-title"
                className="font-heading text-xl font-bold tracking-tight text-[#031233] sm:text-2xl"
              >
                Sign In to Works24
              </h2>
              {listingTitle ? (
                <p className="mt-1 line-clamp-1 text-xs font-medium text-[#526071]">
                  Continue to{" "}
                  <span className="font-semibold text-[#062463]">
                    {listingTitle}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#526071]">
                  Access your candidate profile &amp; applications.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="shrink-0 rounded-lg border border-[#E7E4DC] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-semibold text-[#526071] transition-colors hover:border-[#062463] hover:text-[#031233] cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Segmented Auth Method Switcher */}
          <div className="mt-5 grid grid-cols-2 rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMethod("PASSWORD");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                authMethod === "PASSWORD"
                  ? "bg-white text-[#062463] shadow-2xs"
                  : "text-[#526071] hover:text-[#031233]"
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
              className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                authMethod === "OTP"
                  ? "bg-white text-[#062463] shadow-2xs"
                  : "text-[#526071] hover:text-[#031233]"
              }`}
            >
              Email OTP
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl border border-[#062463]/20 bg-[#EEF3FB] px-3.5 py-2.5 text-xs font-medium text-[#062463]">
              {infoMsg}
            </div>
          )}

          {authMethod === "PASSWORD" ? (
            <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="w24-cand-login-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0B192C]"
                >
                  Email ID
                </label>
                <input
                  id="w24-cand-login-email"
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-slate-400 transition-colors focus:border-[#062463] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#062463]/15"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="w24-cand-login-password"
                    className="block text-xs font-semibold text-[#0B192C]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-xs font-semibold text-[#062463] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="w24-cand-login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 pr-16 text-base sm:text-sm text-[#0B192C] placeholder:text-slate-400 transition-colors focus:border-[#062463] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#062463]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#062463] hover:underline cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="h-11 w-full rounded-xl bg-[#062463] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isBusy ? "Signing in..." : "Login"}
              </button>
            </form>
          ) : otpStep === "EMAIL" ? (
            <form onSubmit={handleDispatchOtp} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="w24-cand-otp-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0B192C]"
                >
                  Email ID
                </label>
                <input
                  id="w24-cand-otp-email"
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 text-base sm:text-sm text-[#0B192C] placeholder:text-slate-400 transition-colors focus:border-[#062463] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#062463]/15"
                />
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="h-11 w-full rounded-xl bg-[#062463] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isBusy ? "Sending OTP..." : "Send 6-Digit OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
                <span className="truncate font-semibold text-[#031233]">
                  {email}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep("EMAIL");
                    setOtp("");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="ml-2 shrink-0 font-semibold text-[#062463] hover:underline cursor-pointer"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#0B192C]">
                  Enter 6-digit verification code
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
                className="h-11 w-full rounded-xl bg-[#062463] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isBusy ? "Verifying..." : "Verify & Login"}
              </button>

              <div className="flex items-center justify-between text-xs text-[#526071]">
                <span>Expires in 5 mins</span>
                {resendCooldown > 0 ? (
                  <span className="font-mono tabular-nums">
                    Resend in {resendCooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleDispatchOtp}
                    className="font-semibold text-[#062463] hover:underline cursor-pointer"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Unified Footer Link (Desktop & Mobile) */}
          <div className="mt-6 border-t border-[#E7E4DC] pt-4 text-center text-xs text-[#526071]">
            New to Works24?{" "}
            <Link
              href="/register"
              onClick={onClose}
              className="font-bold text-[#062463] hover:underline"
            >
              Register for Free
            </Link>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={forgotOpen}
        initialEmail={email}
        onClose={() => setForgotOpen(false)}
        onSuccess={() => {
          setForgotOpen(false);
          onAuthenticated();
        }}
      />
    </>
  );
}