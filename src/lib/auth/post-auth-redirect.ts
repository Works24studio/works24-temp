import { apiRequest } from "@/lib/api/client";
import type { UserPublic } from "@/types/auth";

interface MinimalTalentReadiness {
  profile_completion_pct: number;
}

interface MinimalOrgSummary {
  membership_id: string;
}

export function isSafeInternalRedirect(path: string | null | undefined): path is string {
  if (!path) return false;
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/login") && !path.startsWith("/register");
}

export async function resolvePostAuthDestination(
  user: UserPublic,
  options?: {
    isNewRegistration?: boolean;
    requestedRedirect?: string | null;
  }
): Promise<string> {
  const { isNewRegistration = false, requestedRedirect } = options ?? {};

  if (user.is_super_admin || user.active_persona === "ADMIN") {
    return isSafeInternalRedirect(requestedRedirect) ? requestedRedirect : "/admin";
  }

  if (user.active_persona === "EMPLOYER") {
    try {
      const orgs = await apiRequest<MinimalOrgSummary[]>("/orgs/me", {
        method: "GET",
      });
      if (!Array.isArray(orgs) || orgs.length === 0) {
        return "/onboarding/employer";
      }
    } catch {
      if (isNewRegistration) return "/onboarding/employer";
    }
    return isSafeInternalRedirect(requestedRedirect) ? requestedRedirect : "/organizations";
  }

  // CANDIDATE or FREELANCER
  if (isNewRegistration) {
    return "/onboarding/talent";
  }

  try {
    const profile = await apiRequest<MinimalTalentReadiness>("/talent/me", {
      method: "GET",
    });
    if (profile.profile_completion_pct <= 15) {
      return "/onboarding/talent";
    }
  } catch {
    // Fallback to default workspace if talent check fails transiently
  }

  if (isSafeInternalRedirect(requestedRedirect)) {
    return requestedRedirect;
  }

  return user.active_persona === "FREELANCER" ? "/freelance" : "/jobs";
}