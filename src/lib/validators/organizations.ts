import { z } from "zod";
import type { CompanySizeOption, OrgRoleEnum } from "@/types/organizations";

// Exact parity with backend app/modules/auth/schemas.py -> FREE_EMAIL_DOMAINS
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

// Exact parity with backend app/modules/organizations/schemas.py
export const GSTIN_PATTERN =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const CIN_PATTERN =
  /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

export const COMPANY_SIZE_OPTIONS: CompanySizeOption[] = [
  "1-10",
  "11-50",
  "51-200",
  "201-1000",
  "1000+",
];

export const ORG_ROLE_OPTIONS: Array<{
  value: OrgRoleEnum;
  label: string;
  description: string;
}> = [
  {
    value: "RECRUITER",
    label: "Recruiter",
    description: "Post jobs, search Resdex candidates, and move applicants.",
  },
  {
    value: "HIRING_MANAGER",
    label: "Hiring Manager",
    description: "Review shortlisted candidates, interview notes, and offers.",
  },
  {
    value: "FINANCE",
    label: "Finance & Billing",
    description: "Manage GSTIN/CIN company details and seat billing.",
  },
  {
    value: "ORG_OWNER",
    label: "Workspace Owner",
    description: "Full control over company verification, seats, and roles.",
  },
];

export function extractEmailDomain(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf("@");
  if (atIndex === -1) return "";
  return normalized.slice(atIndex + 1).trim();
}

export function isCorporateEmail(email: string): boolean {
  const domain = extractEmailDomain(email);
  if (!domain || !domain.includes(".")) return false;
  return !FREE_EMAIL_DOMAINS.has(domain);
}

export function normalizeGstinInput(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase().slice(0, 15);
}

export function normalizeCinInput(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase().slice(0, 21);
}

export const corporateWorkEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid official work email address.")
  .refine((val) => isCorporateEmail(val), {
    message:
      "Please use your official company email (personal emails like Gmail, Yahoo, or Outlook are not allowed).",
  });

export const optionalGstinSchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .refine((val) => val === "" || GSTIN_PATTERN.test(val), {
    message:
      "Enter a valid 15-character Indian GSTIN (e.g. 27AABCU9603R1ZM).",
  });

export const optionalCinSchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .refine((val) => val === "" || CIN_PATTERN.test(val), {
    message:
      "Enter a valid 21-character MCA CIN (e.g. U72900DL2020PTC365432).",
  });

export const companySizeSchema = z.enum([
  "1-10",
  "11-50",
  "51-200",
  "201-1000",
  "1000+",
]);

export const organizationCreateSchema = z.object({
  legal_name: z
    .string()
    .trim()
    .min(2, "Registered company name must be at least 2 characters.")
    .max(200, "Company name cannot exceed 200 characters."),
  brand_name: z.string().trim().max(150).nullable().optional(),
  website_url: z
    .string()
    .trim()
    .max(300)
    .refine(
      (val) =>
        !val ||
        val.startsWith("http://") ||
        val.startsWith("https://"),
      {
        message: "Website URL must start with https:// or http://",
      }
    )
    .nullable()
    .optional(),
  industry: z.string().trim().max(100).nullable().optional(),
  company_size: companySizeSchema.nullable().optional(),
  headquarters_city: z.string().trim().max(100).nullable().optional(),
  about: z.string().trim().max(3000).nullable().optional(),
  gstin: optionalGstinSchema.nullable().optional(),
  cin: optionalCinSchema.nullable().optional(),
});

export const inviteOrgMemberSchema = z.object({
  email: corporateWorkEmailSchema,
  role: z.enum(["ORG_OWNER", "HIRING_MANAGER", "RECRUITER", "FINANCE"]),
});