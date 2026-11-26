import { apiRequest } from "@/lib/api/client";
import type {
  TalentFullResponse,
  TalentMaskedPreviewResponse,
  TalentProfileUpsertRequest,
} from "@/types/talent";

export const talentApi = {
  getMe(): Promise<TalentFullResponse> {
    return apiRequest<TalentFullResponse>("/talent/me", {
      method: "GET",
    });
  },

  upsertMe(payload: TalentProfileUpsertRequest): Promise<TalentFullResponse> {
    return apiRequest<TalentFullResponse>("/talent/me", {
      method: "PUT",
      body: {
        ...payload,
        headline: payload.headline?.trim() || null,
        bio: payload.bio?.trim() || null,
        current_city: payload.current_city?.trim() || null,
        resume_drive_url: payload.resume_drive_url?.trim() || null,
      },
    });
  },

  bumpFreshness(): Promise<{ bumped: boolean; last_active_at: string }> {
    return apiRequest<{ bumped: boolean; last_active_at: string }>(
      "/talent/me/bump-freshness",
      {
        method: "POST",
      }
    );
  },

  getPreview(userId: string): Promise<TalentMaskedPreviewResponse> {
    return apiRequest<TalentMaskedPreviewResponse>(`/talent/${userId}/preview`, {
      method: "GET",
    });
  },
};