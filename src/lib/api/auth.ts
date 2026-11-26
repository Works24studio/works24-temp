import { apiRequest, refreshAccessTokenSingleFlight } from "@/lib/api/client";
import type {
  AuthActionResponse,
  PasswordLoginRequest,
  SendOTPRequest,
  SendOTPResponse,
  SessionInfo,
  SwitchPersonaRequest,
  SwitchPersonaResponse,
  TokenResponse,
  UserPublic,
  VerifyOTPRequest,
} from "@/types/auth";

export const authApi = {
  sendOtp(payload: SendOTPRequest): Promise<SendOTPResponse> {
    return apiRequest<SendOTPResponse>("/auth/otp/send", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
  },

  verifyOtp(payload: VerifyOTPRequest): Promise<TokenResponse> {
    return apiRequest<TokenResponse>("/auth/otp/verify", {
      method: "POST",
      body: {
        ...payload,
        full_name: payload.full_name?.trim() || null,
        new_password: payload.new_password || null,
      },
      skipAuth: true,
    });
  },

  loginWithPassword(payload: PasswordLoginRequest): Promise<TokenResponse> {
    return apiRequest<TokenResponse>("/auth/login/password", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
  },

  refreshSession(): Promise<string | null> {
    return refreshAccessTokenSingleFlight();
  },

  getMe(): Promise<UserPublic> {
    return apiRequest<UserPublic>("/auth/me", {
      method: "GET",
    });
  },

  switchPersona(payload: SwitchPersonaRequest): Promise<SwitchPersonaResponse> {
    return apiRequest<SwitchPersonaResponse>("/auth/persona/switch", {
      method: "POST",
      body: payload,
    });
  },

  listSessions(): Promise<SessionInfo[]> {
    return apiRequest<SessionInfo[]>("/auth/sessions", {
      method: "GET",
    });
  },

  logout(): Promise<AuthActionResponse> {
    return apiRequest<AuthActionResponse>("/auth/logout", {
      method: "POST",
      retryOn401: false,
    });
  },

  logoutAllDevices(): Promise<AuthActionResponse> {
    return apiRequest<AuthActionResponse>("/auth/logout-all", {
      method: "POST",
      retryOn401: false,
    });
  },
};