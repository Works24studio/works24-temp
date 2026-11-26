import { z } from "zod";

export const GOOGLE_DRIVE_URL_REGEX =
  /^https:\/\/(drive|docs)\.google\.com\/(file\/d\/|open\?id=|document\/d\/|uc\?id=)[a-zA-Z0-9_-]+.*$/;

export function normalizeSkillTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeEmployerDomain(raw: string): string {
  let clean = raw.trim().toLowerCase();
  if (clean.includes("@")) {
    clean = clean.split("@").pop() || "";
  }
  clean = clean.replace(/^https?:\/\//, "").replace(/^www\./, "");
  clean = clean.split("/")[0]?.split("?")[0]?.trim() || "";
  return clean;
}

export function isValidDomainFormat(domain: string): boolean {
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain);
}

export const driveResumeUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || GOOGLE_DRIVE_URL_REGEX.test(val), {
    message:
      "Enter a valid HTTPS Google Drive or Google Docs link (e.g. https://drive.google.com/file/d/...).",
  });

export const experienceItemSchema = z.object({
  company: z.string().trim().min(1, "Company name is required").max(120),
  role: z.string().trim().min(1, "Role title is required").max(120),
  start_date: z.string().trim().min(4, "Start date is required").max(20),
  end_date: z.string().trim().max(20).nullable().optional(),
  is_current: z.boolean().default(false),
  highlights: z.string().trim().max(600).nullable().optional(),
});

export const educationItemSchema = z.object({
  institution: z.string().trim().min(1, "Institution is required").max(150),
  degree: z.string().trim().min(1, "Degree is required").max(100),
  field: z.string().trim().max(100).nullable().optional(),
  graduation_year: z
    .number()
    .int()
    .min(1970)
    .max(2035)
    .nullable()
    .optional(),
});

export const projectItemSchema = z.object({
  title: z.string().trim().min(1, "Project title is required").max(140),
  description: z.string().trim().max(600).nullable().optional(),
  tech_stack: z.array(z.string().trim()).max(15).default([]),
  live_url: z.string().trim().max(300).nullable().optional(),
});

export const talentProfileUpsertSchema = z.object({
  headline: z.string().trim().max(180).nullable().optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  current_city: z.string().trim().max(100).nullable().optional(),
  preferred_locations: z.array(z.string().trim().min(1)).max(10).default([]),
  skills: z.array(z.string().trim().min(1)).max(50).default([]),
  total_exp_months: z.number().int().min(0).max(600).default(0),
  resume_drive_url: driveResumeUrlSchema.nullable().optional(),
  portfolio_links: z.record(z.string(), z.string()).default({}),
  experience_json: z.array(experienceItemSchema).max(20).default([]),
  education_json: z.array(educationItemSchema).max(10).default([]),
  projects_json: z.array(projectItemSchema).max(15).default([]),
  is_open_to_jobs: z.boolean().default(true),
  current_ctc_inr: z.number().int().min(0).max(500_000_000).nullable().optional(),
  expected_ctc_inr: z.number().int().min(0).max(500_000_000).nullable().optional(),
  notice_period_days: z.number().int().min(0).max(180).nullable().optional(),
  blocked_employer_domains: z.array(z.string().trim().min(3)).max(25).default([]),
});