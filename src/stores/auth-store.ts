"use client";

import { create } from "zustand";
import { authApi } from "@/lib/api/auth";
import { ApiError, bindAuthTokenBridge } from "@/lib/api/client";
import { canSwitchToPersona } from "@/lib/validators/auth";
import type {
  PasswordLoginRequest,
  PersonaEnum,
  SessionInfo,
  TokenResponse,
  UserPublic,
  VerifyOTPRequest,
} from "@/types/auth";

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  expiresAt: number | null;
  sessionId: string | null;
  user: UserPublic | null;
  sessions: SessionInfo[];
  isSwitchingPersona: boolean;
  error: string | null;

  // Lifecycle & Session Actions
  bootstrapSession: () => Promise<void>;
  applyTokenResponse: (payload: TokenResponse) => void;
  verifyOtpAndSignIn: (payload: VerifyOTPRequest) => Promise<UserPublic>;
  loginWithPassword: (payload: PasswordLoginRequest) => Promise<UserPublic>;
  refreshUser: () => Promise<UserPublic | null>;
  switchPersona: (targetPersona: PersonaEnum) => Promise<UserPublic>;
  fetchActiveSessions: () => Promise<SessionInfo[]>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  clearAuthState: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: "initializing",
  accessToken: null,
  expiresAt: null,
  sessionId: null,
  user: null,
  sessions: [],
  isSwitchingPersona: false,
  error: null,

  applyTokenResponse: (payload) => {
    set({
      status: "authenticated",
      accessToken: payload.access_token,
      expiresAt: Date.now() + payload.expires_in * 1000,
      sessionId: payload.session_id,
      user: payload.user,
      error: null,
    });
  },

  clearAuthState: () => {
    set({
      status: "unauthenticated",
      accessToken: null,
      expiresAt: null,
      sessionId: null,
      user: null,
      sessions: [],
      isSwitchingPersona: false,
    });
  },

  clearError: () => set({ error: null }),

  bootstrapSession: async () => {
    // If already authenticated in memory, verify /me
    if (get().accessToken && get().user) {
      set({ status: "authenticated" });
      return;
    }

    set({ status: "initializing" });
    const newAccessToken = await authApi.refreshSession();
    if (!newAccessToken) {
      get().clearAuthState();
    }
  },

  verifyOtpAndSignIn: async (payload) => {
    set({ error: null });
    try {
      const tokenResponse = await authApi.verifyOtp(payload);
      get().applyTokenResponse(tokenResponse);
      return tokenResponse.user;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.detail : "Verification failed.";
      set({ error: message });
      throw err;
    }
  },

  loginWithPassword: async (payload) => {
    set({ error: null });
    try {
      const tokenResponse = await authApi.loginWithPassword(payload);
      get().applyTokenResponse(tokenResponse);
      return tokenResponse.user;
    } catch (err) {
      const message = err instanceof ApiError ? err.detail : "Sign-in failed.";
      set({ error: message });
      throw err;
    }
  },

  refreshUser: async () => {
    try {
      const user = await authApi.getMe();
      set({ user, status: "authenticated" });
      return user;
    } catch {
      return null;
    }
  },

  switchPersona: async (targetPersona) => {
    const currentUser = get().user;
    if (!currentUser) {
      throw new ApiError(401, "You must be signed in to switch persona.");
    }

    if (currentUser.active_persona === targetPersona) {
      return currentUser;
    }

    const check = canSwitchToPersona(
      currentUser.email,
      targetPersona,
      currentUser.is_super_admin
    );
    if (!check.allowed) {
      const msg = check.reason || "Persona switch not permitted.";
      set({ error: msg });
      throw new ApiError(400, msg);
    }

    set({ isSwitchingPersona: true, error: null });
    try {
      const response = await authApi.switchPersona({
        target_persona: targetPersona,
      });
      set({
        accessToken: response.access_token,
        expiresAt: Date.now() + response.expires_in * 1000,
        user: response.user,
        isSwitchingPersona: false,
      });
      return response.user;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.detail : "Unable to switch persona.";
      set({ isSwitchingPersona: false, error: message });
      throw err;
    }
  },

  fetchActiveSessions: async () => {
    const sessions = await authApi.listSessions();
    set({ sessions });
    return sessions;
  },

  logout: async () => {
    try {
      if (get().accessToken) {
        await authApi.logout();
      }
    } finally {
      get().clearAuthState();
    }
  },

  logoutAllDevices: async () => {
    try {
      if (get().accessToken) {
        await authApi.logoutAllDevices();
      }
    } finally {
      get().clearAuthState();
    }
  },
}));

// Wire API client bridge immediately on module load
bindAuthTokenBridge({
  getAccessToken: () => useAuthStore.getState().accessToken,
  onTokensRefreshed: (payload) =>
    useAuthStore.getState().applyTokenResponse(payload),
  onSessionExpired: () => useAuthStore.getState().clearAuthState(),
});