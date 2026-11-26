"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import { normalizeSkillTokens } from "@/lib/validators/listings";
import { useAuth } from "@/hooks/useAuth";
import type {
  ListingResponse,
  ListingTypeEnum,
  WorkModeEnum,
} from "@/types/listings";

const PAGE_SIZE = 18;

export interface GeoCoords {
  lat: number;
  lng: number;
  label: string;
}

export function useListingSearch() {
  const { isInitializing } = useAuth();

  // Search Engine Facet States
  const [listingType, setListingType] = useState<ListingTypeEnum | "ALL">("ALL");
  const [skillQuery, setSkillQuery] = useState("");
  const [city, setCity] = useState("ALL");
  const [workMode, setWorkMode] = useState<WorkModeEnum | "">("");
  const [minBudgetInr, setMinBudgetInr] = useState<number | undefined>(undefined);
  const [geoCoords, setGeoCoords] = useState<GeoCoords | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(25);

  // Results & Pagination States
  const [results, setResults] = useState<ListingResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geoStatus, setGeoStatus] = useState<"idle" | "locating" | "denied">("idle");

  // Slide-over Detail Drawer State
  const [selectedListing, setSelectedListing] = useState<ListingResponse | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const requestSeq = useRef(0);

  const runSearch = useCallback(
    async (append = false, currentOffset = 0) => {
      const seq = ++requestSeq.current;
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setError(null);
        setRequiresAuth(false);
      }

      try {
        const skills = normalizeSkillTokens(skillQuery);
        const batch = await listingsApi.search({
          listing_type: listingType === "ALL" ? undefined : listingType,
          city: geoCoords ? undefined : city === "ALL" ? undefined : city,
          work_mode: workMode || undefined,
          skills: skills.length > 0 ? skills : undefined,
          min_budget: minBudgetInr,
          lat: geoCoords?.lat,
          lng: geoCoords?.lng,
          radius_km: geoCoords ? radiusKm : undefined,
          limit: PAGE_SIZE,
          offset: currentOffset,
        });

        if (seq !== requestSeq.current) return;

        setResults((prev) => (append ? [...prev, ...batch] : batch));
        setHasMore(batch.length === PAGE_SIZE);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        if (err instanceof ApiError && err.status === 401) {
          setRequiresAuth(true);
          setResults([]);
          setHasMore(false);
        } else {
          setError(
            err instanceof ApiError
              ? err.detail
              : "Unable to query Works24 search index."
          );
        }
      } finally {
        if (seq === requestSeq.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [listingType, skillQuery, city, workMode, minBudgetInr, geoCoords, radiusKm]
  );

  // Debounced auto-execution when facets change
  useEffect(() => {
    if (isInitializing) return;
    const timer = window.setTimeout(() => {
      void runSearch(false, 0);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [isInitializing, runSearch]);

  const loadMore = useCallback(() => {
    if (isLoading || isLoadingMore || !hasMore) return;
    void runSearch(true, results.length);
  }, [isLoading, isLoadingMore, hasMore, results.length, runSearch]);

  const enableNearMeGeo = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGeoStatus("denied");
      return;
    }
    setGeoStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Current GPS Location",
        });
        setCity("ALL");
        setGeoStatus("idle");
      },
      () => {
        setGeoStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }, []);

  const clearNearMeGeo = useCallback(() => {
    setGeoCoords(null);
    setGeoStatus("idle");
  }, []);

  const resetAllFilters = useCallback(() => {
    setListingType("ALL");
    setSkillQuery("");
    setCity("ALL");
    setWorkMode("");
    setMinBudgetInr(undefined);
    setGeoCoords(null);
    setRadiusKm(25);
    setGeoStatus("idle");
  }, []);

  const openListingInspector = useCallback(async (item: ListingResponse) => {
    setSelectedListing(item);
    setIsLoadingDetail(true);
    try {
      const fresh = await listingsApi.getDetail(item.id);
      setSelectedListing(fresh);
      setResults((prev) =>
        prev.map((row) => (row.id === fresh.id ? fresh : row))
      );
    } catch {
      // Keep card snapshot if detail refresh fails
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  const markListingApplied = useCallback((listingId: string) => {
    setResults((prev) =>
      prev.map((row) =>
        row.id === listingId
          ? {
              ...row,
              has_applied: true,
              applications_count: row.applications_count + 1,
            }
          : row
      )
    );
    setSelectedListing((prev) =>
      prev && prev.id === listingId
        ? {
            ...prev,
            has_applied: true,
            applications_count: prev.applications_count + 1,
          }
        : prev
    );
  }, []);

  const hasActiveFilters =
    listingType !== "ALL" ||
    skillQuery.trim().length > 0 ||
    city !== "ALL" ||
    workMode !== "" ||
    minBudgetInr !== undefined ||
    geoCoords !== null;

  return {
    // Facets
    listingType,
    setListingType,
    skillQuery,
    setSkillQuery,
    city,
    setCity,
    workMode,
    setWorkMode,
    minBudgetInr,
    setMinBudgetInr,
    geoCoords,
    radiusKm,
    setRadiusKm,
    geoStatus,
    enableNearMeGeo,
    clearNearMeGeo,
    resetAllFilters,
    hasActiveFilters,

    // Feed
    results,
    isLoading,
    isLoadingMore,
    hasMore,
    requiresAuth,
    error,
    runSearch,
    loadMore,

    // Inspector Drawer
    selectedListing,
    setSelectedListing,
    isLoadingDetail,
    openListingInspector,
    markListingApplied,
  };
}