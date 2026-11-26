"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";
import type { SessionInfo } from "@/types/auth";

interface SessionSecurityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatSessionTimestamp(rawEpochSeconds: string): string {
  const numeric = Number(rawEpochSeconds);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return "Active recently";
  }
  return new Date(numeric * 1000).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function summarizeDevice(userAgent: string): string {
  if (!userAgent || userAgent === "Unknown") return "Web Browser Session";
  if (userAgent.includes("Edg/")) return "Microsoft Edge";
  if (userAgent.includes("Chrome/")) return "Google Chrome";
  if (userAgent.includes("Firefox/")) return "Mozilla Firefox";
  if (userAgent.includes("Safari/") && !userAgent.includes("Chrome/")) {
    return "Apple Safari";
  }
  return userAgent.slice(0, 48);
}

export function SessionSecurityDrawer({
  isOpen,
  onClose,
}: SessionSecurityDrawerProps) {
  const router = useRouter();
  const { user, fetchActiveSessions, logout, logoutAllDevices } = useAuth();

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchActiveSessions();
      const sorted = [...list].sort(
        (a, b) => Number(b.is_current) - Number(a.is_current)
      );
      setSessions(sorted);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.detail
          : "Unable to load active device sessions."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchActiveSessions]);

  useEffect(() => {
    if (isOpen && user) {
      void loadSessions();
    }
  }, [isOpen, user, loadSessions]);

  if (!isOpen || !user) return null;

  const handleLogoutCurrent = async () => {
    await logout();
    onClose();
    router.replace("/login");
  };

  const handleRevokeAllDevices = async () => {
    setIsRevokingAll(true);
    setErrorMsg(null);
    try {
      await logoutAllDevices();
      onClose();
      router.replace("/login");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.detail
          : "Failed to terminate all sessions."
      );
      setIsRevokingAll(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-sessions-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#031233]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E7E4DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E7E4DC] px-6 py-5">
          <div>
            <h2
              id="w24-sessions-title"
              className="font-heading text-lg font-bold text-[#031233]"
            >
              Account &amp; Device Sessions
            </h2>
            <p className="mt-0.5 text-xs text-[#526071]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E7E4DC] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#526071] hover:text-[#031233] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#526071]">
              Active Sessions ({sessions.length})
            </span>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadSessions()}
              className="text-xs font-semibold text-[#062463] hover:underline disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {isLoading && sessions.length === 0 ? (
            <div className="space-y-3">
              {[1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-20 animate-pulse rounded-xl border border-[#E7E4DC] bg-[#FAF9F6]"
                />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <p className="rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] p-4 text-xs text-[#526071]">
              No active device sessions found.
            </p>
          ) : (
            <ul className="space-y-3">
              {sessions.map((session) => (
                <li
                  key={session.session_id}
                  className={`rounded-xl border p-4 transition-colors ${
                    session.is_current
                      ? "border-[#062463]/30 bg-[#EEF3FB]/50"
                      : "border-[#E7E4DC] bg-[#FAF9F6]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#031233]">
                      {summarizeDevice(session.device)}
                    </span>
                    {session.is_current && (
                      <span className="rounded-full bg-[#062463] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        Current Device
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#526071]">
                    <span className="font-mono">IP: {session.ip}</span>
                    <span>&bull;</span>
                    <span>
                      Signed in: {formatSessionTimestamp(session.created_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Security Actions */}
        <div className="space-y-2.5 border-t border-[#E7E4DC] bg-[#FAF9F6] px-6 py-4">
          <button
            type="button"
            disabled={isRevokingAll}
            onClick={() => void handleRevokeAllDevices()}
            className="h-10 w-full rounded-xl border border-red-200 bg-white px-4 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60 cursor-pointer"
          >
            {isRevokingAll
              ? "Revoking all sessions..."
              : "Sign Out of All Devices"}
          </button>

          <button
            type="button"
            onClick={() => void handleLogoutCurrent()}
            className="h-10 w-full rounded-xl bg-[#062463] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0F3D91] cursor-pointer"
          >
            Sign Out This Device
          </button>
        </div>
      </aside>
    </div>
  );
}