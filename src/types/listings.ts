export type ListingTypeEnum =
  | "FULL_TIME"
  | "BLUE_COLLAR_QUICK"
  | "FREELANCE_PROJECT"
  | "FREELANCE_GIG";

export type WorkModeEnum = "ONSITE" | "HYBRID" | "REMOTE";

export type BudgetTypeEnum =
  | "ANNUAL_CTC"
  | "MONTHLY_SALARY"
  | "FIXED_PROJECT"
  | "HOURLY_RATE"
  | "TIERED_GIG";

export type ListingStatusEnum =
  | "DRAFT"
  | "PENDING_MODERATION"
  | "ACTIVE"
  | "PAUSED"
  | "CLOSED"
  | "REJECTED";

export type ProposalTypeEnum = "JOB_APPLY" | "FREELANCE_BID" | "GIG_ORDER";

export type ApplicationStatusEnum =
  | "APPLIED"
  | "VIEWED"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "OFFERED"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export interface ScreeningQuestionItem {
  id: string;
  question: string;
  required: boolean;
}

export interface GigPackageTier {
  title: string;
  price_inr: number;
  delivery_days: number;
  revisions: number;
  features: string[];
}

export type GigPackagesMap = Partial<
  Record<"BASIC" | "STANDARD" | "PREMIUM", GigPackageTier>
>;

export interface ListingCreateRequest {
  org_id?: string | null;
  listing_type: ListingTypeEnum;
  title: string;
  description: string;
  skills_required: string[];
  work_mode: WorkModeEnum;
  min_exp_months?: number;
  max_exp_months?: number | null;
  notice_period_max_days?: number | null;
  budget_type: BudgetTypeEnum;
  budget_min_inr?: number | null;
  budget_max_inr?: number | null;
  openings_count?: number;
  location_city?: string | null;
  location_locality?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  radius_km?: number;
  screening_questions?: ScreeningQuestionItem[];
  gig_packages?: GigPackagesMap;
  publish_immediately?: boolean;
}

export interface ListingUpdateRequest {
  title?: string | null;
  description?: string | null;
  skills_required?: string[] | null;
  work_mode?: WorkModeEnum | null;
  min_exp_months?: number | null;
  max_exp_months?: number | null;
  notice_period_max_days?: number | null;
  budget_min_inr?: number | null;
  budget_max_inr?: number | null;
  openings_count?: number | null;
  location_city?: string | null;
  location_locality?: string | null;
  status?: Extract<
    ListingStatusEnum,
    "DRAFT" | "ACTIVE" | "PAUSED" | "CLOSED"
  > | null;
}

export interface HybridConvertRequest {
  sprint_title?: string | null;
  budget_type: Extract<BudgetTypeEnum, "FIXED_PROJECT" | "HOURLY_RATE">;
  budget_min_inr: number;
  budget_max_inr: number;
  publish_immediately?: boolean;
}

export interface ListingResponse {
  id: string;
  org_id: string | null;
  created_by: string;
  listing_type: ListingTypeEnum;
  title: string;
  slug: string;
  description: string;
  skills_required: string[];
  work_mode: WorkModeEnum;
  min_exp_months: number;
  max_exp_months: number | null;
  notice_period_max_days: number | null;
  budget_type: BudgetTypeEnum;
  budget_min_inr: number | null;
  budget_max_inr: number | null;
  openings_count: number;
  location_city: string | null;
  location_locality: string | null;
  radius_km: number;
  screening_questions: ScreeningQuestionItem[];
  gig_packages: GigPackagesMap;
  hybrid_converted_from_id: string | null;
  status: ListingStatusEnum;
  applications_count: number;
  views_count: number;
  boost_expires_at: string | null;
  published_at: string | null;
  created_at: string;
  distance_km: number | null;
  has_applied: boolean;
}

export interface ListingSearchParams {
  q?: string;
  listing_type?: ListingTypeEnum;
  city?: string;
  work_mode?: WorkModeEnum;
  skills?: string[];
  min_budget?: number;
  max_exp_months?: number;
  lat?: number;
  lng?: number;
  radius_km?: number;
  limit?: number;
  offset?: number;
}

export interface ApplyProposalRequest {
  cover_note?: string | null;
  screening_answers?: Record<string, string>;
  bid_amount_inr?: number | null;
  estimated_days?: number | null;
  selected_gig_tier?: "BASIC" | "STANDARD" | "PREMIUM" | null;
}

export interface UpdateApplicationStageRequest {
  status: ApplicationStatusEnum;
  employer_notes?: string | null;
}

export interface ApplicationProposalResponse {
  id: string;
  listing_id: string;
  talent_user_id: string;
  proposal_type: ProposalTypeEnum;
  cover_note: string | null;
  screening_answers: Record<string, string>;
  bid_amount_inr: number | null;
  estimated_days: number | null;
  selected_gig_tier: string | null;
  snapshot_drive_url: string | null;
  status: ApplicationStatusEnum;
  employer_notes: string | null;
  status_updated_at: string;
  created_at: string;
}