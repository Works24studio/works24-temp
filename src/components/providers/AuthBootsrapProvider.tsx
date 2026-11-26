"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { refreshAccessTokenSingleFlight } from "@/lib/api/client";

export function AuthBootstrapProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const bootstrapSession = useAuthStore((s) => s.bootstrapSession);
  const expiresAt = useAuthStore((s) => s.expiresAt);
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  // Proactive background rotation 60s before 15-min RS256 access token expires
  useEffect(() => {
    if (status !== "authenticated" || !expiresAt) return;

    const msUntilRefresh = Math.max(5_000, expiresAt - Date.now() - 60_000);
    const timer = window.setTimeout(() => {
      void refreshAccessTokenSingleFlight();
    }, msUntilRefresh);

    return () => window.clearTimeout(timer);
  }, [status, expiresAt]);

  return <>{children}</>;
}