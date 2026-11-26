"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { QuickAuthModal } from "@/components/auth/QuickAuthModal";
import {
  JobFiltersSidebar,
  type JobsFilterState,
} from "@/components/jobs/JobsFilterSidebar";
import {
  JobDetailModal,
  formatListingCompensation,
  formatListingExperience,
  getListingTypeMeta,
} from "@/components/jobs/JobDetailModal";
import { useAuth } from "@/hooks/useAuth";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import { normalizeSkillTokens } from "@/lib/validators/listings";
import type { ListingResponse, ListingTypeEnum, WorkModeEnum } from "@/types/listings";

const PAGE_SIZE = 10;

const CITIES = [
  "ALL",
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
];

const QUICK_PILLS: Array<{
  label: string;
  type?: ListingTypeEnum;
  mode?: WorkModeEnum;
}> = [
  { label: "Full-Time", type: "FULL_TIME" },
  { label: "Remote Only", mode: "REMOTE" },
  { label: "Hybrid", mode: "HYBRID" },
  { label: "Freelance Sprints", type: "FREELANCE_PROJECT" },
  { label: "Service Gigs", type: "FREELANCE_GIG" },
  { label: "Local Direct", type: "BLUE_COLLAR_QUICK" },
];

function JobsBoardWorkspace() {
  const searchParams = useSearchParams();
  const { isAuthenticated, isInitializing } = useAuth();

  const paramPage = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const paramJobId = searchParams.get("jobId");
  const paramQ = searchParams.get("q");
  const paramSkill = searchParams.get("skill");
  const paramCity = searchParams.get("city");
  const paramType =
    (searchParams.get("type") as ListingTypeEnum | null) || "ALL";
  const paramMode = (searchParams.get("mode") as WorkModeEnum | null) || "";

  const [keywordInput, setKeywordInput] = useState(
    paramQ || paramSkill || ""
  );
  const [city, setCity] = useState(paramCity || "ALL");
  const [page, setPage] = useState(paramPage);
  const [filters, setFilters] = useState<JobsFilterState>({
    listingType: paramType,
    workMode: paramMode,
    minBudget: undefined,
    selectedSkills: [],
    nearMeActive: false,
    radiusKm: 25,
  });

  useEffect(() => {
    setFilters((prev) => {
      if (prev.listingType === paramType && prev.workMode === paramMode) {
        return prev;
      }
      return { ...prev, listingType: paramType, workMode: paramMode };
    });

    if (paramSkill !== null) {
      setKeywordInput((prev) => (prev === paramSkill ? prev : paramSkill));
    } else if (paramQ !== null) {
      setKeywordInput((prev) => (prev === paramQ ? prev : paramQ));
    }

    if (paramCity !== null) {
      setCity((prev) => (prev === paramCity ? prev : paramCity));
    }
  }, [paramType, paramMode, paramSkill, paramQ, paramCity]);

  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [geoError, setGeoError] = useState<string | null>(null);

  const [jobs, setJobs] = useState<ListingResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Popup Job Detail Modal State (Desktop & Mobile)
  const [popupJob, setPopupJob] = useState<ListingResponse | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [autoOpenApply, setAutoOpenApply] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Guest QuickAuthModal Flow
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAuthJob, setPendingAuthJob] = useState<ListingResponse | null>(
    null
  );

  // Lock background scroll when popup modal or mobile filter drawer is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    const locked = popupOpen || mobileFiltersOpen;
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [popupOpen, mobileFiltersOpen]);

  // Close overlays on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPopupOpen(false);
        setMobileFiltersOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const reqSeqRef = useRef(0);
  const initialJobIdRef = useRef<string | null>(paramJobId);

  const combinedSkills = useMemo(() => {
    const typed = normalizeSkillTokens(keywordInput);
    return Array.from(new Set([...typed, ...filters.selectedSkills]));
  }, [keywordInput, filters.selectedSkills]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.listingType !== "ALL") count += 1;
    if (filters.workMode !== "") count += 1;
    if (filters.minBudget !== undefined) count += 1;
    if (filters.nearMeActive) count += 1;
    if (city !== "ALL") count += 1;
    count += filters.selectedSkills.length;
    return count;
  }, [filters, city]);

  const syncUrlParams = useCallback(
    (nextPage: number, nextJobId?: string | null) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams();
      if (keywordInput.trim()) params.set("q", keywordInput.trim());
      if (city !== "ALL") params.set("city", city);
      if (filters.listingType !== "ALL") params.set("type", filters.listingType);
      if (filters.workMode) params.set("mode", filters.workMode);
      if (nextPage > 1) params.set("page", String(nextPage));
      if (nextJobId) params.set("jobId", nextJobId);
      const qs = params.toString();
      window.history.replaceState(null, "", qs ? `/jobs?${qs}` : "/jobs");
    },
    [keywordInput, city, filters.listingType, filters.workMode]
  );

  // Opens Popup Job Detail Modal (Desktop & Mobile)
  const openJobPopup = useCallback(
    async (item: ListingResponse, openApply: boolean) => {
      setPopupJob(item);
      setAutoOpenApply(openApply);
      setPopupOpen(true);
      syncUrlParams(page, item.id);

      setIsLoadingDetail(true);
      try {
        const fresh = await listingsApi.getDetail(item.id);
        setPopupJob((prev) => (prev?.id === fresh.id ? fresh : prev));
      } catch {
        // Keep card summary if detail refresh fails transiently
      } finally {
        setIsLoadingDetail(false);
      }
    },
    [page, syncUrlParams]
  );

  const closeJobPopup = useCallback(() => {
    setPopupOpen(false);
    setAutoOpenApply(false);
    syncUrlParams(page, null);
  }, [page, syncUrlParams]);

  const fetchJobsPage = useCallback(
    async (targetPage: number) => {
      const seq = ++reqSeqRef.current;
      setIsLoading(true);
      setRequiresSignIn(false);
      setFetchError(null);

      try {
        const data = await listingsApi.search({
          listing_type:
            filters.listingType === "ALL" ? undefined : filters.listingType,
          city: !geoCoords && city !== "ALL" ? city : undefined,
          work_mode: filters.workMode || undefined,
          skills: combinedSkills.length > 0 ? combinedSkills : undefined,
          min_budget: filters.minBudget,
          lat: geoCoords?.lat,
          lng: geoCoords?.lng,
          radius_km: geoCoords ? filters.radiusKm : undefined,
          limit: PAGE_SIZE,
          offset: (targetPage - 1) * PAGE_SIZE,
        });

        if (seq !== reqSeqRef.current) return;
        setJobs(data);

        // If deep-linked via ?jobId=..., automatically pop open that job modal once
        const deepLinkedId = initialJobIdRef.current;
        initialJobIdRef.current = null;
        if (deepLinkedId) {
          const match = data.find((d) => d.id === deepLinkedId);
          if (match) {
            void openJobPopup(match, false);
          } else {
            void listingsApi
              .getDetail(deepLinkedId)
              .then((full) => {
                if (seq === reqSeqRef.current) {
                  setPopupJob(full);
                  setPopupOpen(true);
                }
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        if (seq !== reqSeqRef.current) return;
        if (err instanceof ApiError && err.status === 401) {
          setRequiresSignIn(true);
          setJobs([]);
        } else {
          setFetchError(
            err instanceof ApiError
              ? err.detail
              : "Unable to load opportunities right now."
          );
        }
      } finally {
        if (seq === reqSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [filters, geoCoords, city, combinedSkills, openJobPopup]
  );

  useEffect(() => {
    if (isInitializing) return;
    const timer = window.setTimeout(() => {
      void fetchJobsPage(page);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [isInitializing, page, fetchJobsPage]);

  const handleFilterChange = useCallback((patch: Partial<JobsFilterState>) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleNearMe = useCallback(() => {
    if (filters.nearMeActive) {
      setGeoCoords(null);
      setGeoError(null);
      handleFilterChange({ nearMeActive: false });
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Geolocation is unavailable in this browser.");
      return;
    }

    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        handleFilterChange({ nearMeActive: true });
      },
      () => {
        setGeoError("Location permission denied. Select a city instead.");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }, [filters.nearMeActive, handleFilterChange]);

  const handleResetAll = useCallback(() => {
    setKeywordInput("");
    setCity("ALL");
    setGeoCoords(null);
    setGeoError(null);
    setPage(1);
    setFilters({
      listingType: "ALL",
      workMode: "",
      minBudget: undefined,
      selectedSkills: [],
      nearMeActive: false,
      radiusKm: 25,
    });
  }, []);

  const handleCardApplyClick = (
    item: ListingResponse,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      setPendingAuthJob(item);
      setAuthModalOpen(true);
      return;
    }
    void openJobPopup(item, true);
  };

  const handleAuthSuccess = useCallback(() => {
    setAuthModalOpen(false);
    void fetchJobsPage(page);
    if (pendingAuthJob) {
      const target = pendingAuthJob;
      setPendingAuthJob(null);
      void openJobPopup(target, true);
    }
  }, [fetchJobsPage, page, pendingAuthJob, openJobPopup]);

  const handleListingApplied = useCallback((listingId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === listingId
          ? {
              ...j,
              has_applied: true,
              applications_count: j.applications_count + 1,
            }
          : j
      )
    );
    setPopupJob((prev) =>
      prev && prev.id === listingId
        ? {
            ...prev,
            has_applied: true,
            applications_count: prev.applications_count + 1,
          }
        : prev
    );
  }, []);

  const handleConsumeAutoApply = useCallback(() => {
    setAutoOpenApply(false);
  }, []);

  const handleRequestAuth = useCallback((item: ListingResponse) => {
    setPopupOpen(false);
    setPendingAuthJob(item);
    setAuthModalOpen(true);
  }, []);

  const itemListSchema = useMemo(() => {
    if (jobs.length === 0) return null;
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Works24 Verified Jobs & Freelance Opportunities",
      numberOfItems: jobs.length,
      itemListElement: jobs.map((job, index) => ({
        "@type": "ListItem",
        position: (page - 1) * PAGE_SIZE + index + 1,
        url: `https://works24.in/jobs?jobId=${job.id}`,
        name: job.title,
      })),
    };
  }, [jobs, page]);

  const hasNextPage = jobs.length === PAGE_SIZE;
  const startItemNum = jobs.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItemNum = (page - 1) * PAGE_SIZE + jobs.length;

  return (
    <div className="min-h-dvh bg-[#FAF9F6] pt-16 sm:pt-[72px] text-[#0B192C] flex flex-col">
      {itemListSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
        />
      )}

      {/* Top Sticky Search Bar & Quick-Pill Strip */}
      <section
        aria-label="Job search bar"
        className="sticky top-16 sm:top-[72px] z-20 border-b border-[#DCD7C9] bg-[#FFFFFF] px-4 py-3 sm:px-6 lg:px-8"
      >
        <div className="mx-auto w-full max-w-[1440px]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              void fetchJobsPage(1);
            }}
            className="flex flex-col gap-2.5 md:flex-row md:items-center"
          >
            {/* Role / Skill Search Input */}
            <div className="flex min-w-0 flex-1 items-center rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3.5 focus-within:border-[#062463] focus-within:bg-[#FFFFFF]">
              <input
                type="search"
                aria-label="Search by skill, role, or keyword"
                value={keywordInput}
                onChange={(e) => {
                  setKeywordInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search skills or roles (e.g. python, react, product design)..."
                className="h-11 w-full min-w-0 bg-transparent text-base sm:text-sm font-medium text-[#0B192C] placeholder:text-[#7A869A] focus:outline-none"
              />
              {keywordInput && (
                <button
                  type="button"
                  onClick={() => {
                    setKeywordInput("");
                    setPage(1);
                  }}
                  className="ml-2 shrink-0 px-1 text-xs font-bold text-[#526071] hover:text-[#031233] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* City + Search + Mobile Filters Row */}
            <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:shrink-0 sm:items-center sm:gap-2.5">
              <select
                aria-label="Filter by city"
                value={city}
                onChange={(e) => {
                  setGeoCoords(null);
                  setFilters((prev) => ({ ...prev, nearMeActive: false }));
                  setCity(e.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 sm:min-w-[164px] rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-base sm:text-xs font-bold text-[#031233] focus:border-[#062463] focus:outline-none cursor-pointer"
              >
                <option value="ALL">All India Cities</option>
                {CITIES.filter((c) => c !== "ALL").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-11 min-w-[104px] sm:min-w-[128px] rounded-xl bg-[#062463] px-4 sm:px-6 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer"
                >
                  Search Jobs
                </button>

                {/* Mobile Filters Drawer Trigger */}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#031233] lg:hidden cursor-pointer"
                >
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-[#062463] px-1.5 py-0.5 font-mono text-[10px] text-[#FFFFFF]">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Quick Horizontal Filter Pills */}
          <div className="no-scrollbar mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5">
            {QUICK_PILLS.map((pill) => {
              const isActive =
                (pill.type && filters.listingType === pill.type) ||
                (pill.mode && filters.workMode === pill.mode);

              return (
                <button
                  key={pill.label}
                  type="button"
                  onClick={() => {
                    if (pill.type) {
                      handleFilterChange({
                        listingType:
                          filters.listingType === pill.type ? "ALL" : pill.type,
                      });
                    } else if (pill.mode) {
                      handleFilterChange({
                        workMode:
                          filters.workMode === pill.mode ? "" : pill.mode,
                      });
                    }
                  }}
                  className={`min-h-8 shrink-0 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                      : "border-[#DCD7C9] bg-[#FAF9F6] text-[#0B192C] hover:border-[#062463] hover:bg-[#FFFFFF]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-8 shrink-0 px-2 text-xs font-bold text-[#9E6B11] underline cursor-pointer"
              >
                Reset ({activeFilterCount})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace: Left Filter Rail + Wide 10-Per-Page Opportunity Directory */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_1fr] lg:items-start">
          {/* Left Sticky Filter Sidebar */}
          <div className="hidden lg:block lg:sticky lg:top-[192px] lg:max-h-[calc(100dvh-212px)] lg:overflow-y-auto lg:pr-2">
            <JobFiltersSidebar
              filters={filters}
              onChange={handleFilterChange}
              onReset={handleResetAll}
              onToggleNearMe={handleToggleNearMe}
              geoError={geoError}
              activeFilterCount={activeFilterCount}
            />
          </div>

          {/* Right Opportunity Directory (10 Per Page, Clicking Any Card or "View Job" Pops Up Modal) */}
          <section aria-label="Matching jobs directory" className="min-w-0">
            <div className="mb-4 flex items-center justify-between rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <h1 className="font-heading text-base font-extrabold text-[#031233]">
                Opportunities
                </h1>
                <p className="mt-0.5 text-xs font-medium text-[#526071]">
                  {isLoading
                    ? "Active Jobs..."
                    : jobs.length > 0
                      ? `Showing ${startItemNum}–${endItemNum} (10 per page) • Click role for full details`
                      : "0 matching roles"}
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-1 font-mono text-xs font-bold text-[#062463]">
                Page {page}
              </span>
            </div>

            {!isLoading && requiresSignIn && (
              <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9E6B11]">
                  VERIFIED 
                </p>
                <h2 className="mt-1.5 font-heading text-lg font-extrabold text-[#031233]">
                  Sign in to browse &amp; apply to live roles
                </h2>
                <p className="mt-1 text-xs text-[#526071]">
                  Log in with your candidate account to see roles and apply
                  in one click.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="mt-4 h-11 rounded-lg bg-[#062463] px-6 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                >
                  Sign In Now
                </button>
              </div>
            )}

            {!isLoading && fetchError && (
              <div className="rounded-2xl border border-[#DC2626] bg-[#FFFFFF] p-6 text-center">
                <p className="text-xs font-bold text-[#991B1B]">{fetchError}</p>
                <button
                  type="button"
                  onClick={() => void fetchJobsPage(page)}
                  className="mt-3 rounded-lg bg-[#062463] px-5 py-2 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                >
                  Retry Search
                </button>
              </div>
            )}

            {isLoading && (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5"
                  >
                    <div className="h-3.5 w-24 rounded bg-[#F3F1EC]" />
                    <div className="mt-3 h-5 w-3/4 rounded bg-[#F3F1EC]" />
                    <div className="mt-2 h-3.5 w-1/2 rounded bg-[#F3F1EC]" />
                    <div className="mt-4 h-10 w-full rounded bg-[#F3F1EC]" />
                  </div>
                ))}
              </div>
            )}

            {!isLoading && !requiresSignIn && !fetchError && jobs.length === 0 && (
              <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-10 text-center">
                <p className="font-heading text-base font-bold text-[#031233]">
                  No jobs match your current filters
                </p>
                <p className="mt-1 text-xs text-[#526071]">
                  Clear one or more filters or return to Page 1.
                </p>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="mt-4 h-10 rounded-lg bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* 10-Per-Page Responsive Card Grid */}
            {!isLoading && jobs.length > 0 && (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {jobs.map((item) => {
                  const meta = getListingTypeMeta(item.listing_type);

                  return (
                    <article
                      key={item.id}
                      onClick={() => void openJobPopup(item, false)}
                      className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 transition-colors hover:border-[#062463] cursor-pointer"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`inline-flex rounded border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="shrink-0 text-[11px] font-semibold text-[#526071]">
                            {item.work_mode}
                            {item.distance_km !== null
                              ? ` • ${item.distance_km} km`
                              : ""}
                          </span>
                        </div>

                        <h2 className="mt-2.5 line-clamp-2 break-words font-heading text-base font-extrabold leading-snug text-[#031233] sm:text-lg">
                          {item.title}
                        </h2>

                        <p className="mt-1 text-xs font-medium text-[#526071]">
                          {item.location_city || "Remote / Pan-India"}
                          {" • "}
                          {formatListingExperience(
                            item.min_exp_months,
                            item.max_exp_months
                          )}
                          {item.notice_period_max_days !== null
                            ? ` • Max ${item.notice_period_max_days}d notice`
                            : ""}
                        </p>

                        <p className="tabular-figures mt-2.5 text-sm font-extrabold text-[#062463]">
                          {formatListingCompensation(item)}
                        </p>

                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#526071]">
                          {item.description}
                        </p>

                        {item.skills_required.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.skills_required.slice(0, 4).map((sk) => (
                              <span
                                key={sk}
                                className="rounded border border-[#DCD7C9] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-bold text-[#0B192C]"
                              >
                                {sk}
                              </span>
                            ))}
                            {item.skills_required.length > 4 && (
                              <span className="px-1 text-[11px] font-semibold text-[#526071]">
                                +{item.skills_required.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Footer Row: Applicants + Paired "View Job" & "Apply" Buttons */}
                      <div className="mt-4 border-t border-[#DCD7C9] pt-3.5">
                        <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-[#526071]">
                          <span className="tabular-figures">
                            {item.openings_count} Opening
                            {item.openings_count === 1 ? "" : "s"}
                          </span>
                          <span className="tabular-figures">
                            {item.applications_count} Applied
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void openJobPopup(item, false);
                            }}
                            className="h-10 rounded-xl border border-[#062463] bg-[#FFFFFF] px-3 text-xs font-bold text-[#062463] transition-colors hover:bg-[#EEF3FB] cursor-pointer"
                          >
                            View Job
                          </button>

                          {item.has_applied ? (
                            <span className="flex h-10 items-center justify-center rounded-xl border border-[#059669] bg-[#ECFDF5] px-3 text-xs font-extrabold text-[#065F46]">
                              Applied &#10003;
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => handleCardApplyClick(item, e)}
                              className="h-10 rounded-xl bg-[#062463] px-3 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer"
                            >
                              {meta.applyCta}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* 10-Per-Page Pagination Bar */}
            {!isLoading && (jobs.length > 0 || page > 1) && (
              <nav
                aria-label="Jobs pagination"
                className="mt-5 flex items-center justify-between rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] px-4 py-3.5"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="h-10 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  &larr; Previous
                </button>

                <span className="font-mono text-xs font-bold text-[#031233]">
                  Page {page}
                </span>

                <button
                  type="button"
                  disabled={!hasNextPage}
                  onClick={() => {
                    setPage((p) => p + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="h-10 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  Next &rarr;
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>

      {/* Mobile Filters Slide-Over Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter jobs"
          className="fixed inset-0 z-50 flex justify-end bg-[#031233]/70 lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-sm flex-col bg-[#FAF9F6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DCD7C9] bg-[#FFFFFF] px-5 py-4">
              <span className="font-heading text-sm font-extrabold text-[#031233]">
                Refine Results
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-9 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] cursor-pointer"
              >
                Show Results
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <JobFiltersSidebar
                filters={filters}
                onChange={handleFilterChange}
                onReset={handleResetAll}
                onToggleNearMe={handleToggleNearMe}
                geoError={geoError}
                activeFilterCount={activeFilterCount}
              />
            </div>
          </div>
        </div>
      )}

      {/* Popup Full Job Detail & Apply Modal (Mobile Bottom-Sheet + Desktop Centered Modal) */}
      <JobDetailModal
        listing={popupJob}
        isOpen={popupOpen}
        isLoadingDetail={isLoadingDetail}
        isAuthenticated={isAuthenticated}
        autoOpenApply={autoOpenApply}
        onConsumeAutoApply={handleConsumeAutoApply}
        onRequestAuth={handleRequestAuth}
        onAppliedSuccess={handleListingApplied}
        onClose={closeJobPopup}
      />

      {/* Candidate Login Modal (Opens when Guest Clicks Apply) */}
      <QuickAuthModal
        isOpen={authModalOpen}
        listingTitle={pendingAuthJob?.title}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAuthJob(null);
        }}
        onAuthenticated={handleAuthSuccess}
      />
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#FAF9F6] pt-24 text-center text-xs font-bold text-[#031233]">
          Loading Works24 Jobs Directory...
        </div>
      }
    >
      <JobsBoardWorkspace />
    </Suspense>
  );
}