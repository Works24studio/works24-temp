import { apiRequest } from "@/lib/api/client";
import type {
  InviteOrgMemberRequest,
  MyOrgSummaryResponse,
  OrganizationCreateRequest,
  OrganizationDetailResponse,
  OrganizationResponse,
  OrganizationUpdateRequest,
  OrgMemberResponse,
  UpdateOrgMemberRequest,
} from "@/types/organizations";

function cleanOptionalText(val?: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const organizationsApi = {
  create(
    payload: OrganizationCreateRequest
  ): Promise<OrganizationDetailResponse> {
    return apiRequest<OrganizationDetailResponse>("/orgs", {
      method: "POST",
      body: {
        legal_name: payload.legal_name.trim(),
        brand_name: cleanOptionalText(payload.brand_name),
        website_url: cleanOptionalText(payload.website_url),
        industry: cleanOptionalText(payload.industry),
        company_size: payload.company_size || null,
        headquarters_city: cleanOptionalText(payload.headquarters_city),
        about: cleanOptionalText(payload.about),
        gstin: payload.gstin?.trim().toUpperCase() || null,
        cin: payload.cin?.trim().toUpperCase() || null,
      },
    });
  },

  listMine(): Promise<MyOrgSummaryResponse[]> {
    return apiRequest<MyOrgSummaryResponse[]>("/orgs/me", {
      method: "GET",
    });
  },

  getDetail(orgId: string): Promise<OrganizationDetailResponse> {
    return apiRequest<OrganizationDetailResponse>(`/orgs/${orgId}`, {
      method: "GET",
    });
  },

  update(
    orgId: string,
    payload: OrganizationUpdateRequest
  ): Promise<OrganizationResponse> {
    const cleanedBody: OrganizationUpdateRequest = {};

    if (payload.legal_name !== undefined && payload.legal_name !== null) {
      cleanedBody.legal_name = payload.legal_name.trim();
    }
    if (payload.brand_name !== undefined) {
      cleanedBody.brand_name = cleanOptionalText(payload.brand_name);
    }
    if (payload.website_url !== undefined) {
      cleanedBody.website_url = cleanOptionalText(payload.website_url);
    }
    if (payload.industry !== undefined) {
      cleanedBody.industry = cleanOptionalText(payload.industry);
    }
    if (payload.company_size !== undefined) {
      cleanedBody.company_size = payload.company_size || null;
    }
    if (payload.headquarters_city !== undefined) {
      cleanedBody.headquarters_city = cleanOptionalText(
        payload.headquarters_city
      );
    }
    if (payload.about !== undefined) {
      cleanedBody.about = cleanOptionalText(payload.about);
    }
    if (payload.gstin !== undefined) {
      cleanedBody.gstin = payload.gstin?.trim().toUpperCase() || null;
    }
    if (payload.cin !== undefined) {
      cleanedBody.cin = payload.cin?.trim().toUpperCase() || null;
    }

    return apiRequest<OrganizationResponse>(`/orgs/${orgId}`, {
      method: "PATCH",
      body: cleanedBody,
    });
  },

  inviteMember(
    orgId: string,
    payload: InviteOrgMemberRequest
  ): Promise<OrgMemberResponse> {
    return apiRequest<OrgMemberResponse>(`/orgs/${orgId}/members/invite`, {
      method: "POST",
      body: {
        email: payload.email.trim().toLowerCase(),
        role: payload.role,
      },
    });
  },

  acceptInvite(orgId: string): Promise<OrgMemberResponse> {
    return apiRequest<OrgMemberResponse>(`/orgs/${orgId}/members/accept`, {
      method: "POST",
    });
  },

  updateMember(
    orgId: string,
    memberId: string,
    payload: UpdateOrgMemberRequest
  ): Promise<OrgMemberResponse> {
    return apiRequest<OrgMemberResponse>(
      `/orgs/${orgId}/members/${memberId}`,
      {
        method: "PATCH",
        body: payload,
      }
    );
  },
};