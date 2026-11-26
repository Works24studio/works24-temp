import { apiRequest } from "@/lib/api/client";
import { buildValidatedSearchParams } from "@/lib/validators/listings";
import type {
  ApplicationProposalResponse,
  ApplyProposalRequest,
  HybridConvertRequest,
  ListingCreateRequest,
  ListingResponse,
  ListingSearchParams,
  ListingUpdateRequest,
  UpdateApplicationStageRequest,
} from "@/types/listings";

export const listingsApi = {
  search(rawParams: ListingSearchParams = {}): Promise<ListingResponse[]> {
    const params = buildValidatedSearchParams(rawParams);
    const query = new URLSearchParams();

    if (params.q) query.set("q", params.q);
    if (params.listing_type) query.set("listing_type", params.listing_type);
    if (params.city) query.set("city", params.city);
    if (params.work_mode) query.set("work_mode", params.work_mode);
    if (params.min_budget !== undefined) {
      query.set("min_budget", String(params.min_budget));
    }
    if (params.skills) {
      for (const skill of params.skills) {
        query.append("skills", skill);
      }
    }
    if (params.lat !== undefined && params.lng !== undefined) {
      query.set("lat", String(params.lat));
      query.set("lng", String(params.lng));
      query.set("radius_km", String(params.radius_km ?? 25));
    }

    query.set("limit", String(params.limit ?? 18));
    query.set("offset", String(params.offset ?? 0));

    const qs = query.toString();
    return apiRequest<ListingResponse[]>(`/listings${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
  },

  getDetail(listingId: string): Promise<ListingResponse> {
    return apiRequest<ListingResponse>(`/listings/${listingId}`, {
      method: "GET",
    });
  },

  create(payload: ListingCreateRequest): Promise<ListingResponse> {
    return apiRequest<ListingResponse>("/listings", {
      method: "POST",
      body: {
        ...payload,
        title: payload.title.trim(),
        description: payload.description.trim(),
        location_city: payload.location_city?.trim() || null,
        location_locality: payload.location_locality?.trim() || null,
      },
    });
  },

  update(
    listingId: string,
    payload: ListingUpdateRequest
  ): Promise<ListingResponse> {
    return apiRequest<ListingResponse>(`/listings/${listingId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  convertToFreelance(
    listingId: string,
    payload: HybridConvertRequest
  ): Promise<ListingResponse> {
    return apiRequest<ListingResponse>(
      `/listings/${listingId}/convert-to-freelance`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  applyOrBid(
    listingId: string,
    payload: ApplyProposalRequest
  ): Promise<ApplicationProposalResponse> {
    return apiRequest<ApplicationProposalResponse>(
      `/listings/${listingId}/apply`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  getMyApplications(): Promise<ApplicationProposalResponse[]> {
    return apiRequest<ApplicationProposalResponse[]>(
      "/listings/me/applications",
      {
        method: "GET",
      }
    );
  },

  listApplicants(listingId: string): Promise<ApplicationProposalResponse[]> {
    return apiRequest<ApplicationProposalResponse[]>(
      `/listings/${listingId}/applicants`,
      {
        method: "GET",
      }
    );
  },

  updateApplicantStage(
    listingId: string,
    applicationId: string,
    payload: UpdateApplicationStageRequest
  ): Promise<ApplicationProposalResponse> {
    return apiRequest<ApplicationProposalResponse>(
      `/listings/${listingId}/applicants/${applicationId}`,
      {
        method: "PATCH",
        body: payload,
      }
    );
  },
};