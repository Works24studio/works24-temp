export type ResumeLinkStatus = "UNCHECKED" | "ACCESSIBLE" | "RESTRICTED_403";
export type KYCStatus = "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED";

export interface ExperienceItem {
  company: string;
  role: string;
  start_date: string;
  end_date?: string | null;
  is_current: boolean;
  highlights?: string | null;
}

export interface EducationItem {
  institution: string;
  degree: string;
  field?: string | null;
  graduation_year?: number | null;
}

export interface ProjectItem {
  title: string;
  description?: string | null;
  tech_stack: string[];
  live_url?: string | null;
}

export interface TalentProfileUpsertRequest {
  headline?: string | null;
  bio?: string | null;
  current_city?: string | null;
  preferred_locations: string[];
  skills: string[];
  total_exp_months: number;
  resume_drive_url?: string | null;
  portfolio_links: Record<string, string>;
  experience_json: ExperienceItem[];
  education_json: EducationItem[];
  projects_json: ProjectItem[];
  is_open_to_jobs: boolean;
  current_ctc_inr?: number | null;
  expected_ctc_inr?: number | null;
  notice_period_days?: number | null;
  blocked_employer_domains: string[];
}

export interface TalentFullResponse {
  user_id: string;
  full_name: string;
  email: string;
  headline: string | null;
  bio: string | null;
  current_city: string | null;
  preferred_locations: string[];
  skills: string[];
  total_exp_months: number;
  resume_drive_url: string | null;
  resume_link_status: ResumeLinkStatus;
  portfolio_links: Record<string, string>;
  experience_json: ExperienceItem[];
  education_json: EducationItem[];
  projects_json: ProjectItem[];
  is_open_to_jobs: boolean;
  current_ctc_inr: number | null;
  expected_ctc_inr: number | null;
  notice_period_days: number | null;
  blocked_employer_domains: string[];
  is_freelancer_enabled: boolean;
  hourly_rate_inr: number | null;
  weekly_availability_hours: number | null;
  kyc_status: KYCStatus;
  pan_masked: string | null;
  upi_id: string | null;
  profile_completion_pct: number;
  last_active_at: string;
  updated_at: string;
}

export interface TalentMaskedPreviewResponse {
  user_id: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  current_city: string | null;
  preferred_locations: string[];
  skills: string[];
  total_exp_months: number;
  has_verified_drive_resume: boolean;
  resume_link_status: ResumeLinkStatus;
  portfolio_links: Record<string, string>;
  experience_json: ExperienceItem[];
  education_json: EducationItem[];
  projects_json: ProjectItem[];
  is_open_to_jobs: boolean;
  expected_ctc_inr: number | null;
  notice_period_days: number | null;
  is_freelancer_enabled: boolean;
  hourly_rate_inr: number | null;
  weekly_availability_hours: number | null;
  kyc_status: KYCStatus;
  profile_completion_pct: number;
  last_active_at: string;
  is_pii_unlocked: boolean;
}