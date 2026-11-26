"use client";

import { useEffect, useState } from "react";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { sendOTPSchema, verifyOTPSchema } from "@/lib/validators/auth";
import { useAuth } from "@/hooks/useAuth";
import type { UserPublic } from "@/types/auth";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSuccess?: (user: UserPublic) => void;
}

export function ForgotPasswordModal({
  isOpen,
  initialEmail = "",
  onClose,
  onSuccess,
}: ForgotPasswordModalProps) {
  const { verifyOtpAndSignIn } = useAuth();

  const [step, setStep] = useState<"EMAIL" | "VERIFY">("EMAIL");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep("EMAIL");
      setEmail(initialEmail);
      setOtp("");
      setNewPassword("");
      setRepeatPassword("");
      setShowPasswords(false);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialEmail]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const passwordsMismatch =
    repeatPassword.length > 0 && newPassword !== repeatPassword;

  const handleDispatchResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = sendOTPSchema.safeParse({
      email,
      purpose: "RESET_PASSWORD",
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
      setStep("VERIFY");
      setOtp("");
      setResendCooldown(60);
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.detail
          : "Unable to dispatch verification code. Please try again."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 8) {
      setErrorMsg("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword.length > 128) {
      setErrorMsg("New password cannot exceed 128 characters.");
      return;
    }

    if (newPassword !== repeatPassword) {
      setErrorMsg("New password and Repeat password do not match.");
      return;
    }

    const parsed = verifyOTPSchema.safeParse({
      email,
      otp,
      purpose: "RESET_PASSWORD",
      intended_persona: "CANDIDATE",
      new_password: newPassword,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Enter the 6-digit verification code."
      );
      return;
    }

    setIsBusy(true);
    try {
      const user = await verifyOtpAndSignIn({
        email: parsed.data.email,
        otp: parsed.data.otp,
        purpose: "RESET_PASSWORD",
        intended_persona: "CANDIDATE",
        new_password: newPassword,
      });
      onSuccess?.(user);
      onClose();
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-reset-password-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#031233]/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-2xl border border-[#E7E4DC] bg-white p-6 shadow-[0_24px_56px_-14px_rgba(3,18,51,0.24)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-md border border-[#D99B26]/40 bg-[#FDF8EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9E6B11]">
              Account Recovery
            </span>
            <h2
              id="w24-reset-password-title"
              className="mt-2 font-heading text-xl font-bold tracking-tight text-[#031233]"
            >
              Reset your password
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#526071]">
              {step === "EMAIL"
                ? "Enter your registered email address to receive a 6-digit security verification code."
                : "Enter the 6-digit code sent to your email and set your new password."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close password recovery modal"
            className="shrink-0 rounded-lg border border-[#E7E4DC] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#526071] transition-colors hover:text-[#031233] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Feedback Alerts */}
        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-red-700"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mt-4 rounded-xl border border-[#062463]/20 bg-[#EEF3FB] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#062463]">
            {infoMsg}
          </div>
        )}

        {/* Step 1: Request Reset OTP */}
        {step === "EMAIL" ? (
          <form onSubmit={handleDispatchResetOtp} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="w24-recovery-email"
                className="mb-1.5 block text-xs font-semibold text-[#0B192C]"
              >
                Registered email address
              </label>
              <input
                id="w24-recovery-email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="h-11 w-full rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 text-sm text-[#0B192C] placeholder:text-slate-400 transition-colors focus:border-[#062463] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#062463]/15"
              />
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="h-11 w-full rounded-xl bg-[#062463] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isBusy ? "Sending verification code..." : "Send Verification Code"}
            </button>
          </form>
        ) : (
          /* Step 2: Verify 6-Digit Code & Set New Password */
          <form onSubmit={handleCompleteReset} className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
              <span className="truncate font-semibold text-[#031233]">
                {email}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep("EMAIL");
                  setOtp("");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="shrink-0 font-semibold text-[#062463] hover:underline cursor-pointer"
              >
                Change
              </button>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#0B192C]">
                6-digit verification code
              </label>
              <OtpCodeInput
                value={otp}
                onChange={setOtp}
                disabled={isBusy}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0B192C]">
                  Create new password
                </span>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="text-[11px] font-semibold text-[#062463] hover:underline cursor-pointer"
                >
                  {showPasswords ? "Hide" : "Show"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  aria-label="New password"
                  className="h-11 w-full rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] px-3.5 text-sm text-[#0B192C] placeholder:text-slate-400 transition-colors focus:border-[#062463] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#062463]/15"
                />

                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                  placeholder="Repeat password"
                  aria-label="Repeat new password"
                  className={`h-11 w-full rounded-xl border bg-[#FAF9F6] px-3.5 text-sm text-[#0B192C] placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                    passwordsMismatch
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                      : "border-[#E7E4DC] focus:border-[#062463] focus:ring-[#062463]/15"
                  }`}
                />
              </div>

              {passwordsMismatch && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  Passwords do not match.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isBusy || otp.length !== 6 || passwordsMismatch}
              className="h-11 w-full rounded-xl bg-[#062463] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0F3D91] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isBusy ? "Updating password..." : "Update Password & Sign In"}
            </button>

            <div className="flex items-center justify-between text-xs text-[#526071]">
              <span>Code valid for 5 minutes</span>
              {resendCooldown > 0 ? (
                <span className="font-mono tabular-nums">
                  Resend in {resendCooldown}s
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleDispatchResetOtp}
                  className="font-semibold text-[#062463] hover:underline cursor-pointer"
                >
                  Resend code
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}