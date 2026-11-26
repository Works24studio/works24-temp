import { z } from "zod";
import type { PersonaEnum } from "@/types/auth";

export const FREE_EMAIL_DOMAINS = new Set<string>([
  "gmail.com",
  "yahoo.com",
  "yahoo.in",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "rediffmail.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
]);

export function extractEmailDomain(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf("@");
  return atIndex === -1 ? "" : normalized.slice(atIndex + 1);
}

export function isFreeEmailDomain(email: string): boolean {
  const domain = extractEmailDomain(email);
  return domain.length > 0 && FREE_EMAIL_DOMAINS.has(domain);
}

export const personaEnumSchema = z.enum([
  "CANDIDATE",
  "FREELANCER",
  "EMPLOYER",
  "ADMIN",
]);

export const otpPurposeSchema = z.enum(["LOGIN", "REGISTER", "RESET_PASSWORD"]);

export const sendOTPSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address."),
    purpose: otpPurposeSchema.default("LOGIN"),
    intended_persona: personaEnumSchema.default("CANDIDATE"),
  })
  .superRefine((data, ctx) => {
    if (data.intended_persona === "EMPLOYER" && isFreeEmailDomain(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message:
          "Employer accounts require an official company domain email (free email providers are not permitted).",
      });
    }
  });

export const verifyOTPSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address."),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Verification code must be exactly 6 digits."),
    purpose: otpPurposeSchema.default("LOGIN"),
    intended_persona: personaEnumSchema.default("CANDIDATE"),
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name cannot exceed 120 characters.")
      .optional()
      .or(z.literal("")),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters.")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.intended_persona === "EMPLOYER" && isFreeEmailDomain(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Employer onboarding requires a corporate email domain.",
      });
    }
  });

export const passwordLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
});

export function canSwitchToPersona(
  email: string,
  targetPersona: PersonaEnum,
  isSuperAdmin: boolean
): { allowed: boolean; reason?: string } {
  if (targetPersona === "ADMIN" && !isSuperAdmin) {
    return { allowed: false, reason: "Super Admin privileges required." };
  }
  if (targetPersona === "EMPLOYER" && isFreeEmailDomain(email)) {
    return {
      allowed: false,
      reason: "Cannot switch to Employer persona with a free email domain.",
    };
  }
  return { allowed: true };
}