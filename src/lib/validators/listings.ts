import { z } from "zod";
import type {
  ListingSearchParams,
  ListingTypeEnum,
  WorkModeEnum,
} from "@/types/listings";

export const listingTypeSchema = z.enum([
  "FULL_TIME",
  "BLUE_COLLAR_QUICK",
  "FREELANCE_PROJECT",
  "FREELANCE_GIG",
]);

export const workModeSchema = z.enum(["ONSITE", "HYBRID", "REMOTE"]);

export function normalizeSkillTokens(rawInput: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];

  for (const part of rawInput.split(",")) {
    const cleaned = part.trim().toLowerCase().slice(0, 50);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      tokens.push(cleaned);
    }
    if (tokens.length >= 20) break;
  }

  return tokens;
}

export function buildValidatedSearchParams(
  raw: ListingSearchParams
): ListingSearchParams {
  const cleaned: ListingSearchParams = {
    limit: Math.min(50, Math.max(1, raw.limit ?? 18)),
    offset: Math.max(0, raw.offset ?? 0),
  };

  if (raw.q && raw.q.trim()) {
    cleaned.q = raw.q.trim().slice(0, 120);
  }

  if (raw.listing_type && listingTypeSchema.safeParse(raw.listing_type).success) {
    cleaned.listing_type = raw.listing_type as ListingTypeEnum;
  }

  if (raw.work_mode && workModeSchema.safeParse(raw.work_mode).success) {
    cleaned.work_mode = raw.work_mode as WorkModeEnum;
  }

  if (raw.city && raw.city.trim() && raw.city.trim().toUpperCase() !== "ALL") {
    cleaned.city = raw.city.trim().slice(0, 100);
  }

  if (raw.skills && raw.skills.length > 0) {
    const normalized = Array.from(
      new Set(raw.skills.map((s) => s.trim().toLowerCase()).filter(Boolean))
    );
    if (normalized.length > 0) cleaned.skills = normalized;
  }

  if (typeof raw.min_budget === "number" && raw.min_budget > 0) {
    cleaned.min_budget = Math.floor(raw.min_budget);
  }

  if (typeof raw.max_exp_months === "number" && raw.max_exp_months >= 0) {
    cleaned.max_exp_months = Math.floor(raw.max_exp_months);
  }

  if (
    typeof raw.lat === "number" &&
    typeof raw.lng === "number" &&
    raw.lat >= -90 &&
    raw.lat <= 90 &&
    raw.lng >= -180 &&
    raw.lng <= 180
  ) {
    cleaned.lat = Number(raw.lat.toFixed(6));
    cleaned.lng = Number(raw.lng.toFixed(6));
    cleaned.radius_km = Math.min(200, Math.max(1, raw.radius_km ?? 25));
  }

  return cleaned;
}

export const applyProposalSchema = z.object({
  cover_note: z
    .string()
    .max(3000, "Cover note cannot exceed 3000 characters.")
    .optional(),
  screening_answers: z.record(z.string(), z.string()).default({}),
  bid_amount_inr: z
    .number()
    .int()
    .min(100)
    .max(100_000_000)
    .nullable()
    .optional(),
  estimated_days: z.number().int().min(1).max(365).nullable().optional(),
  selected_gig_tier: z
    .enum(["BASIC", "STANDARD", "PREMIUM"])
    .nullable()
    .optional(),
});