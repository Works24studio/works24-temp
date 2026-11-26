"use client";

import { create } from "zustand";
import { talentApi } from "@/lib/api/talent";
import { ApiError } from "@/lib/api/client";
import type {
  TalentFullResponse,
  TalentProfileUpsertRequest,
} from "@/types/talent";

interface TalentState {
  profile: TalentFullResponse | null;
  isLoading: boolean;
  isSaving: boolean;
  lastFetchedAt: number | null;
  error: string | null;
  freshnessBumpedToday: boolean;
  freelanceNotifyJoined: boolean;

  fetchProfile: (force?: boolean) => Promise<TalentFullResponse | null>;
  saveProfile: (payload: TalentProfileUpsertRequest) => Promise<TalentFullResponse>;
  bumpProfileFreshness: () => Promise<{ ok: boolean; message: string }>;
  joinFreelanceWaitlist: () => void;
  resetTalentState: () => void;
}

const STALE_TTL_MS = 60_000;
let inflightProfileFetch: Promise<TalentFullResponse | null> | null = null;

function readInitialWaitlistFlag(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("w24_freelance_waitlist") === "1";
}

export const useTalentStore = create<TalentState>((set, get) => ({
  profile: null,
  isLoading: false,
  isSaving: false,
  lastFetchedAt: null,
  error: null,
  freshnessBumpedToday: false,
  freelanceNotifyJoined: readInitialWaitlistFlag(),

  fetchProfile: async (force = false) => {
    const { profile, lastFetchedAt } = get();
    const isFresh =
      !force &&
      profile !== null &&
      lastFetchedAt !== null &&
      Date.now() - lastFetchedAt < STALE_TTL_MS;

    if (isFresh) {
      return profile;
    }

    if (inflightProfileFetch) {
      return inflightProfileFetch;
    }

    set({ isLoading: true, error: null });

    inflightProfileFetch = (async () => {
      try {
        const data = await talentApi.getMe();
        set({
          profile: data,
          isLoading: false,
          lastFetchedAt: Date.now(),
          error: null,
        });
        return data;
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.detail
            : "Unable to load your talent profile.";
        set({ isLoading: false, error: message });
        return null;
      } finally {
        inflightProfileFetch = null;
      }
    })();

    return inflightProfileFetch;
  },

  saveProfile: async (payload) => {
    set({ isSaving: true, error: null });
    try {
      const updated = await talentApi.upsertMe(payload);
      set({
        profile: updated,
        isSaving: false,
        lastFetchedAt: Date.now(),
        error: null,
      });

      // If Celery is verifying the Drive link asynchronously, refresh once after 3s
      if (
        updated.resume_drive_url &&
        updated.resume_link_status === "UNCHECKED"
      ) {
        window.setTimeout(() => {
          void get().fetchProfile(true);
        }, 3000);
      }

      return updated;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail
          : "Failed to save profile changes.";
      set({ isSaving: false, error: message });
      throw err;
    }
  },

  bumpProfileFreshness: async () => {
    try {
      const res = await talentApi.bumpFreshness();
      set((state) => ({
        freshnessBumpedToday: true,
        profile: state.profile
          ? { ...state.profile, last_active_at: res.last_active_at }
          : null,
      }));
      return {
        ok: true,
        message: "Profile freshness boosted. Your profile now ranks higher in recruiter searches.",
      };
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        set({ freshnessBumpedToday: true });
        return {
          ok: false,
          message: err.detail || "You can boost profile freshness once every 24 hours.",
        };
      }
      return {
        ok: false,
        message:
          err instanceof ApiError
            ? err.detail
            : "Unable to boost profile freshness right now.",
      };
    }
  },

  joinFreelanceWaitlist: () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("w24_freelance_waitlist", "1");
    }
    set({ freelanceNotifyJoined: true });
  },

  resetTalentState: () => {
    inflightProfileFetch = null;
    set({
      profile: null,
      isLoading: false,
      isSaving: false,
      lastFetchedAt: null,
      error: null,
      freshnessBumpedToday: false,
    });
  },
}));