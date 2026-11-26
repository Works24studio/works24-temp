"use client";

import { useAuthStore } from "@/stores/auth-store";
import { canSwitchToPersona, isFreeEmailDomain } from "@/lib/validators/auth";
import type { PersonaEnum } from "@/types/auth";

export function useAuth() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const sessionId = useAuthStore((s) => s.sessionId);
  const sessions = useAuthStore((s) => s.sessions);
  const isSwitchingPersona = useAuthStore((s) => s.isSwitchingPersona);
  const error = useAuthStore((s) => s.error);

  const verifyOtpAndSignIn = useAuthStore((s) => s.verifyOtpAndSignIn);
  const loginWithPassword = useAuthStore((s) => s.loginWithPassword);
  const switchPersona = useAuthStore((s) => s.switchPersona);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const fetchActiveSessions = useAuthStore((s) => s.fetchActiveSessions);
  const logout = useAuthStore((s) => s.logout);
  const logoutAllDevices = useAuthStore((s) => s.logoutAllDevices);
  const clearError = useAuthStore((s) => s.clearError);

  const isAuthenticated = status === "authenticated" && Boolean(user && accessToken);
  const isInitializing = status === "initializing";
  const activePersona: PersonaEnum | null = user?.active_persona ?? null;

  const canEnableEmployer = user
    ? !isFreeEmailDomain(user.email)
    : false;

  const checkPersonaAccess = (target: PersonaEnum) =>
    user
      ? canSwitchToPersona(user.email, target, user.is_super_admin)
      : { allowed: false, reason: "Not authenticated." };

  return {
    status,
    isInitializing,
    isAuthenticated,
    user,
    accessToken,
    sessionId,
    activePersona,
    sessions,
    isSwitchingPersona,
    error,
    canEnableEmployer,
    checkPersonaAccess,
    verifyOtpAndSignIn,
    loginWithPassword,
    switchPersona,
    refreshUser,
    fetchActiveSessions,
    logout,
    logoutAllDevices,
    clearError,
  };
}