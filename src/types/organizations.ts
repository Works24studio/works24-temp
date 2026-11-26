export type OrgVerificationStatusEnum =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

export type OrgRoleEnum =
  | "ORG_OWNER"
  | "HIRING_MANAGER"
  | "RECRUITER"
  | "FINANCE";

export type OrgMemberStatusEnum = "INVITED" | "ACTIVE" | "SUSPENDED";

export type CompanySizeOption =
  | "1-10"
  | "11-50"
  | "51-200"
  | "201-1000"
  | "1000+";

export interface OrganizationCreateRequest {
  legal_name: string;
  brand_name?: string | null;
  website_url?: string | null;
  industry?: string | null;
  company_size?: CompanySizeOption | null;
  headquarters_city?: string | null;
  about?: string | null;
  gstin?: string | null;
  cin?: string | null;
}

export interface OrganizationUpdateRequest {
  legal_name?: string | null;
  brand_name?: string | null;
  website_url?: string | null;
  industry?: string | null;
  company_size?: CompanySizeOption | null;
  headquarters_city?: string | null;
  about?: string | null;
  gstin?: string | null;
  cin?: string | null;
}

export interface InviteOrgMemberRequest {
  email: string;
  role: OrgRoleEnum;
}

export interface UpdateOrgMemberRequest {
  role?: OrgRoleEnum;
  status?: Extract<OrgMemberStatusEnum, "ACTIVE" | "SUSPENDED">;
}

export interface VerifyOrganizationAdminRequest {
  verification_status: Extract<
    OrgVerificationStatusEnum,
    "VERIFIED" | "REJECTED" | "SUSPENDED"
  >;
  verification_notes?: string | null;
  max_seats?: number | null;
}

export interface OrgMemberResponse {
  id: string;
  org_id: string;
  user_id: string | null;
  invited_email: string;
  role: OrgRoleEnum;
  status: OrgMemberStatusEnum;
  joined_at: string | null;
  created_at: string;
}

export interface OrganizationResponse {
  id: string;
  legal_name: string;
  brand_name: string | null;
  domain: string;
  website_url: string | null;
  industry: string | null;
  company_size: string | null;
  headquarters_city: string | null;
  about: string | null;
  gstin: string | null;
  cin: string | null;
  verification_status: OrgVerificationStatusEnum;
  verification_notes: string | null;
  verified_at: string | null;
  max_seats: number;
  created_at: string;
}

export interface OrganizationDetailResponse extends OrganizationResponse {
  active_seats_used: number;
  members: OrgMemberResponse[];
  my_role: OrgRoleEnum;
}

export interface MyOrgSummaryResponse {
  org: OrganizationResponse;
  membership_id: string;
  role: OrgRoleEnum;
  status: OrgMemberStatusEnum;
}