"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { QuickAuthModal } from "@/components/auth/QuickAuthModal";
import { useAuth } from "@/hooks/useAuth";
import { useListingSearch } from "@/hooks/useListingSearch";
import { listingsApi } from "@/lib/api/listings";
import { ApiError } from "@/lib/api/client";
import { normalizeSkillTokens } from "@/lib/validators/listings";
import type {
  ListingResponse,
  ListingTypeEnum,
  WorkModeEnum,
} from "@/types/listings";

const EXPERIENCE_OPTIONS: Array<{
  label: string;
  value: string;
  minMonths: number | null;
  maxMonths: number | null;
}> = [
  { label: "Select experience", value: "ANY", minMonths: null, maxMonths: null },
  { label: "Fresher (0–1 Yrs)", value: "0-1", minMonths: 0, maxMonths: 12 },
  { label: "1–3 Years", value: "1-3", minMonths: 12, maxMonths: 36 },
  { label: "3–5 Years", value: "3-5", minMonths: 36, maxMonths: 60 },
  { label: "5–8 Years", value: "5-8", minMonths: 60, maxMonths: 96 },
  { label: "8+ Years", value: "8+", minMonths: 96, maxMonths: null },
];

interface DiscoveryCategory {
  id: string;
  label: string;
  listingType?: ListingTypeEnum | "ALL";
  workMode?: WorkModeEnum | "";
}

const DISCOVERY_PILLS: DiscoveryCategory[] = [
  { id: "remote", label: "Remote", workMode: "REMOTE" },
  { id: "enterprise", label: "Enterprise", listingType: "FULL_TIME" },
  { id: "freelance", label: "Freelance", listingType: "FREELANCE_PROJECT" },
  { id: "gigs", label: "Quick Gigs", listingType: "FREELANCE_GIG" },
  { id: "local", label: "Local Jobs", listingType: "BLUE_COLLAR_QUICK" },
  { id: "hybrid", label: "Hybrid", workMode: "HYBRID" },
];

function formatMoney(item: ListingResponse): string {
  const min = item.budget_min_inr;
  const max = item.budget_max_inr;
  if (!min && !max) return "Compensation Undisclosed";

  const fmt = (n: number) =>
    item.budget_type === "ANNUAL_CTC"
      ? `₹${(n / 100_000).toFixed(1).replace(/\.0$/, "")}L`
      : `₹${n.toLocaleString("en-IN")}`;

  const suffix: Record<ListingResponse["budget_type"], string> = {
    ANNUAL_CTC: " / yr",
    MONTHLY_SALARY: " / mo",
    FIXED_PROJECT: " fixed",
    HOURLY_RATE: " / hr",
    TIERED_GIG: " package",
  };

  return min && max && min !== max
    ? `${fmt(min)} – ${fmt(max)}${suffix[item.budget_type]}`
    : `${fmt(min || max || 0)}${suffix[item.budget_type]}`;
}

function formatExperience(minMonths: number, maxMonths: number | null): string {
  const minYrs = Math.floor(minMonths / 12);
  const maxYrs = maxMonths ? Math.floor(maxMonths / 12) : null;
  if (minYrs === 0 && (!maxYrs || maxYrs === 0)) return "Fresher / 0–1 Yrs";
  if (maxYrs && maxYrs > minYrs) return `${minYrs}–${maxYrs} Yrs`;
  return `${minYrs}+ Yrs`;
}

function renderPrefixHighlight(label: string, query: string) {
  const q = query.trim();
  if (!q) return <span className="font-semibold text-[#0B192C]">{label}</span>;

  const idx = label.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) {
    return <span className="font-semibold text-[#0B192C]">{label}</span>;
  }

  const before = label.slice(0, idx);
  const match = label.slice(idx, idx + q.length);
  const after = label.slice(idx + q.length);

  return (
    <span className="text-[#0B192C]">
      {before}
      <span className="font-normal text-[#526071]">{match}</span>
      <span className="font-bold text-[#031233]">{after}</span>
    </span>
  );
}

export function Works24SearchEngine() {
  const { isAuthenticated } = useAuth();
  const search = useListingSearch();

  // Live catalog index learned automatically from database listings
  const [catalogListings, setCatalogListings] = useState<ListingResponse[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [expBucket, setExpBucket] = useState("ANY");
  const [locationInput, setLocationInput] = useState("");
  const [lastRecentSearch, setLastRecentSearch] = useState<{
    query: string;
    city: string;
  } | null>(null);

  const searchBarRef = useRef<HTMLDivElement>(null);

  // Guest -> Candidate Login Modal -> Auto-Resume Apply State
  const [pendingListing, setPendingListing] = useState<ListingResponse | null>(
    null
  );
  const [authOpen, setAuthOpen] = useState(false);

  // Slide-over Job Details & Apply Drawer State
  const [coverNote, setCoverNote] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("14");
  const [selectedTier, setSelectedTier] = useState<
    "BASIC" | "STANDARD" | "PREMIUM"
  >("BASIC");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  // Automatically hydrate search vocabulary from live database listings
  useEffect(() => {
    let active = true;
    void listingsApi
      .search({ limit: 50, offset: 0 })
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setCatalogListings(rows);
        }
      })
      .catch(() => {
        // Silent fallback if guest access is restricted; live search results still populate index
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Merge any newly fetched search results into the learned catalog
  useEffect(() => {
    if (search.results.length === 0) return;
    setCatalogListings((prev) => {
      const map = new Map<string, ListingResponse>();
      for (const item of prev) map.set(item.id, item);
      for (const item of search.results) map.set(item.id, item);
      return Array.from(map.values());
    });
  }, [search.results]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchBarRef.current &&
        !searchBarRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
        setActiveIdx(-1);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Dynamically learned cities from live listings
  const dynamicCities = useMemo(() => {
    const seen = new Set<string>();
    for (const item of catalogListings) {
      const city = item.location_city?.trim();
      if (city) seen.add(city);
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b));
  }, [catalogListings]);

  // 100% Database-Learned Predictive Suggestions (Titles + Indexed Skills)
  const suggestions = useMemo(() => {
    const q = search.skillQuery.trim().toLowerCase();
    const items: Array<{
      id: string;
      label: string;
      meta?: string;
      kind: "ROLE" | "SKILL";
      listing?: ListingResponse;
      skill?: string;
    }> = [];

    const seenLabels = new Set<string>();

    // 1. Matching live listings (titles & skills)
    for (const item of catalogListings) {
      const titleMatch = !q || item.title.toLowerCase().includes(q);
      const skillMatch =
        !q || item.skills_required.some((s) => s.toLowerCase().includes(q));

      if ((titleMatch || skillMatch) && !seenLabels.has(item.title.toLowerCase())) {
        seenLabels.add(item.title.toLowerCase());
        items.push({
          id: `role-${item.id}`,
          label: item.title,
          meta: `${item.location_city || "Remote"} • ${formatMoney(item)}`,
          kind: "ROLE",
          listing: item,
        });
      }
      if (items.length >= 4) break;
    }

    // 2. Learned skills extracted from active database listings
    const skillCounts = new Map<string, number>();
    for (const item of catalogListings) {
      for (const rawSkill of item.skills_required) {
        const sk = rawSkill.trim().toLowerCase();
        if (!sk) continue;
        if (!q || sk.includes(q)) {
          skillCounts.set(sk, (skillCounts.get(sk) ?? 0) + 1);
        }
      }
    }

    const sortedSkills = Array.from(skillCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    );

    for (const [skill, count] of sortedSkills) {
      if (seenLabels.has(skill)) continue;
      seenLabels.add(skill);
      items.push({
        id: `skill-${skill}`,
        label: skill,
        meta: `${count} active ${count === 1 ? "listing" : "listings"}`,
        kind: "SKILL",
        skill,
      });
      if (items.length >= 8) break;
    }

    return items;
  }, [catalogListings, search.skillQuery]);

  const querySummary = useMemo(() => {
    const tokens = normalizeSkillTokens(search.skillQuery);
    const label = tokens.length > 0 ? tokens.join(", ") : "All Verified Roles";
    return search.city !== "ALL" ? `${label} in ${search.city}` : label;
  }, [search.skillQuery, search.city]);

  const commitLocationFilter = (rawLoc: string) => {
    const trimmed = rawLoc.trim();
    if (!trimmed) {
      search.setCity("ALL");
      return "ALL";
    }
    const matched = dynamicCities.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    const resolved = matched || trimmed;
    search.setCity(resolved);
    return resolved;
  };

  const executeSearch = (overrideQuery?: string, overrideCity?: string) => {
    const finalQuery =
      overrideQuery !== undefined ? overrideQuery : search.skillQuery;
    const finalCity =
      overrideCity !== undefined
        ? overrideCity
        : commitLocationFilter(locationInput);

    if (overrideQuery !== undefined) {
      search.setSkillQuery(overrideQuery);
    }

    setDropdownOpen(false);
    setActiveIdx(-1);
    setHasSearched(true);

    if (finalQuery.trim() || finalCity !== "ALL") {
      setLastRecentSearch({
        query: finalQuery.trim() || "All Open Roles",
        city: finalCity === "ALL" ? "All India" : finalCity,
      });
    }

    void search.runSearch(false, 0);
  };

const handleExperienceChange = (val: string) => {
  setExpBucket(val);
  if (!hasSearched && val !== "ANY") {
    setHasSearched(true);
    void search.runSearch(false, 0);
  }
};

const displayedResults = useMemo(() => {
  if (expBucket === "ANY") return search.results;

  const bucket = EXPERIENCE_OPTIONS.find((opt) => opt.value === expBucket);
  if (!bucket) return search.results;

  return search.results.filter((item) => {
    const roleMin = item.min_exp_months ?? 0;
    const roleMax = item.max_exp_months ?? 600;

    if (bucket.minMonths !== null && roleMax < bucket.minMonths) return false;
    if (bucket.maxMonths !== null && roleMin > bucket.maxMonths) return false;
    return true;
  });
}, [search.results, expBucket]);

  const handlePillClick = (pill: DiscoveryCategory) => {
    setDropdownOpen(false);
    setActiveIdx(-1);
    setHasSearched(true);

    if (pill.listingType) {
      search.setListingType(pill.listingType);
    } else {
      search.setListingType("ALL");
    }

    if (pill.workMode !== undefined) {
      search.setWorkMode(pill.workMode);
    } else {
      search.setWorkMode("");
    }
  };

  const handleClearAllFilters = () => {
    search.resetAllFilters();
    setLocationInput("");
    setExpBucket("ANY");
    setDropdownOpen(false);
    setActiveIdx(-1);
    setHasSearched(false);
  };

  const openApplyDrawer = (item: ListingResponse) => {
    setCoverNote("");
    setBidAmount(item.budget_min_inr ? String(item.budget_min_inr) : "");
    setEstimatedDays("14");
    setSelectedTier("BASIC");
    setAnswers({});
    setFeedback(null);
    void search.openListingInspector(item);
  };

  const handleApplyNow = (item: ListingResponse, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isAuthenticated) {
      setPendingListing(item);
      setAuthOpen(true);
      return;
    }
    openApplyDrawer(item);
  };

  const handleSelectSuggestion = (entry: (typeof suggestions)[number]) => {
    setDropdownOpen(false);
    setActiveIdx(-1);
    if (entry.listing) {
      handleApplyNow(entry.listing);
      return;
    }
    executeSearch(entry.skill ?? entry.label);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i < suggestions.length - 1 ? i + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i > 0 ? i - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeIdx]);
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
      setActiveIdx(-1);
    }
  };

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = search.selectedListing;
    if (!target) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      await listingsApi.applyOrBid(target.id, {
        cover_note: coverNote.trim() || null,
        screening_answers: answers,
        bid_amount_inr:
          target.listing_type === "FREELANCE_PROJECT" && bidAmount
            ? Number(bidAmount)
            : null,
        estimated_days:
          target.listing_type === "FREELANCE_PROJECT" && estimatedDays
            ? Number(estimatedDays)
            : null,
        selected_gig_tier:
          target.listing_type === "FREELANCE_GIG" ? selectedTier : null,
      });
      search.markListingApplied(target.id);
      setFeedback({
        ok: true,
        msg: "Application sent! Your structured profile and resume link are with the hiring team.",
      });
    } catch (err) {
      setFeedback({
        ok: false,
        msg:
          err instanceof ApiError
            ? err.detail
            : "Something went wrong. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const showResults = hasSearched || search.hasActiveFilters;

  return (
    <main className="min-h-dvh w-full bg-[#FAF9F6] text-[#0B192C] flex flex-col justify-center px-4 sm:px-6 lg:px-12 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
      {/* Centered Search Engine Hero */}
      <section
        className={`w-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          showResults ? "pt-24 sm:pt-28 pb-5" : "pt-24 pb-16 sm:py-28"
        }`}
      >
        <div className="mx-auto flex w-full max-w-[920px] flex-col items-center text-center">
          <h1
            className="font-heading font-extrabold tracking-tight text-[#031233] transition-all duration-500"
            style={{
              fontSize: showResults
                ? "clamp(1.4rem, 2.6vw, 1.95rem)"
                : "clamp(2rem, 4.4vw, 3.1rem)",
              lineHeight: 1.15,
            }}
          >
            Jobs that <span className="text-w24-gold">fit your</span> profile
          </h1>

          {!showResults && (
            <p className="mt-2.5 text-sm font-medium text-[#526071] sm:text-base">
              Verified full-time careers, freelance sprints &amp; direct roles across India
            </p>
          )}

          {/* 3-Segment Elevated Pill Search Bar + Live Learned Dropdown */}
          <div
            ref={searchBarRef}
            className={`relative w-full ${showResults ? "mt-6" : "mt-9"}`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeSearch();
              }}
              className="relative z-20 flex flex-col md:flex-row items-stretch md:items-center rounded-2xl md:rounded-full border border-[#E7E4DC] bg-white p-2 md:pl-7 shadow-[0_18px_48px_-12px_rgba(6,36,99,0.10),0_4px_14px_-4px_rgba(6,36,99,0.04)] transition-all duration-200 focus-within:border-[#D99B26] focus-within:shadow-[0_22px_54px_-12px_rgba(6,36,99,0.15),0_0_0_3px_rgba(217,155,38,0.12)]"
            >
              {/* Segment 1: Skills / Designations / Companies */}
              <div className="relative flex flex-1 items-center">
                <input
                  type="text"
                  role="combobox"
                  aria-expanded={dropdownOpen && suggestions.length > 0}
                  aria-autocomplete="list"
                  aria-label="Enter skills, designations, or companies"
                  value={search.skillQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    search.setSkillQuery(e.target.value);
                    setDropdownOpen(true);
                    setActiveIdx(-1);
                  }}
                  onKeyDown={onInputKeyDown}
                  placeholder="Enter skills / designations / companies"
                  className="h-12 w-full bg-transparent px-3 md:px-0 text-sm sm:text-[15px] font-medium text-[#0B192C] placeholder:text-[#7A869A] focus:outline-none"
                />
                {search.skillQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      search.setSkillQuery("");
                      setActiveIdx(-1);
                    }}
                    className="mr-2 shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold text-[#526071] hover:bg-[#FAF9F6] hover:text-[#031233] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="hidden md:block h-6 w-px bg-[#E7E4DC] mx-2" />

              {/* Segment 2: Experience Selector */}
              <div className="border-t md:border-t-0 border-[#E7E4DC] py-1 md:py-0 px-3 md:px-2">
                <select
                  aria-label="Select experience"
                  value={expBucket}
                  onChange={(e) => handleExperienceChange(e.target.value)}
                  className="h-11 w-full md:w-44 bg-transparent text-sm font-medium text-[#526071] focus:text-[#0B192C] focus:outline-none cursor-pointer"
                >
                  {EXPERIENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden md:block h-6 w-px bg-[#E7E4DC] mx-2" />

              {/* Segment 3: Location Input + Search CTA */}
              <div className="flex items-center justify-between gap-2 border-t md:border-t-0 border-[#E7E4DC] pt-2 md:pt-0 pl-3 md:pl-2">
                <input
                  type="text"
                  list="w24-learned-cities"
                  aria-label="Enter location"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="Enter location"
                  className="h-11 w-full md:w-36 bg-transparent text-sm font-medium text-[#0B192C] placeholder:text-[#7A869A] focus:outline-none"
                />
                <datalist id="w24-learned-cities">
                  {dynamicCities.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>

                <button
                  type="submit"
                  className="h-12 shrink-0 rounded-full bg-[#062463] px-8 text-sm font-bold tracking-wide text-white shadow-xs transition-colors duration-200 hover:bg-[#0F3D91] cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Live Database-Learned Autocomplete Dropdown */}
            <div
              className={`absolute left-2 right-2 md:left-6 md:right-auto md:w-[440px] top-full mt-2 z-30 origin-top transition-all duration-200 ease-out ${
                dropdownOpen && suggestions.length > 0
                  ? "opacity-100 translate-y-0 pointer-events-auto"
                  : "opacity-0 -translate-y-1.5 pointer-events-none"
              }`}
            >
              <ul
                role="listbox"
                className="overflow-hidden rounded-2xl border border-[#E7E4DC] bg-white py-2 text-left shadow-[0_24px_54px_-12px_rgba(3,18,51,0.18)]"
              >
                {suggestions.map((item, idx) => {
                  const isHighlighted = idx === activeIdx;
                  return (
                    <li
                      key={item.id}
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectSuggestion(item);
                      }}
                      className={`flex items-center justify-between gap-3 px-5 py-2.5 text-sm transition-colors cursor-pointer ${
                        isHighlighted ? "bg-[#EEF3FB]" : "hover:bg-[#FAF9F6]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate">
                          {renderPrefixHighlight(item.label, search.skillQuery)}
                        </p>
                        {item.meta && (
                          <p className="mt-0.5 truncate text-[11px] font-medium text-[#526071]">
                            {item.meta}
                          </p>
                        )}
                      </div>

                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.kind === "ROLE"
                            ? "border border-[#D99B26]/40 bg-[#FDF8EC] text-[#9E6B11]"
                            : "bg-[#EEF3FB] text-[#062463]"
                        }`}
                      >
                        {item.kind}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Recent Search Context Pill */}
          {lastRecentSearch && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  executeSearch(
                    lastRecentSearch.query === "All Open Roles"
                      ? ""
                      : lastRecentSearch.query,
                    lastRecentSearch.city === "All India"
                      ? "ALL"
                      : lastRecentSearch.city
                  )
                }
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E4DC] bg-white px-4 py-1.5 text-xs shadow-2xs transition-colors hover:border-[#D99B26] cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#D99B26]" />
                <span className="font-medium text-[#526071]">
                  {lastRecentSearch.query} • {lastRecentSearch.city}
                </span>
                <span className="font-bold text-[#062463]">
                  {search.results.length > 0
                    ? `${search.results.length} active`
                    : "Explore"}
                </span>
              </button>
            </div>
          )}

          {/* 6 Text-Only Discovery Pills (Zero Icons) */}
          {!showResults && (
            <div className="mt-10 flex w-full max-w-[780px] flex-wrap items-center justify-center gap-3">
              {DISCOVERY_PILLS.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handlePillClick(pill)}
                  className="group inline-flex items-center gap-2 rounded-xl border border-[#E7E4DC] bg-white px-5 py-3 text-xs sm:text-sm font-bold text-[#0B192C] shadow-[0_4px_14px_-6px_rgba(6,36,99,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D99B26]/60 hover:text-[#062463] hover:shadow-[0_12px_24px_-10px_rgba(6,36,99,0.12)] cursor-pointer"
                >
                  <span>{pill.label}</span>
                  <span className="text-xs font-semibold text-[#7A869A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#062463]">
                    &rsaquo;
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Inline Search Results Stream */}
      {showResults && (
        <section
          aria-label="Search Results"
          className="mx-auto w-full max-w-4xl pt-2 pb-16"
        >
          <div className="overflow-hidden rounded-2xl border border-[#E7E4DC] bg-white shadow-[0_14px_40px_-14px_rgba(6,36,99,0.09)]">
            {/* Results Header Bar + Quick Mode Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E4DC] px-5 py-3.5 text-xs sm:px-7">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "FULL_TIME", label: "Full-Time" },
                    { id: "FREELANCE_PROJECT", label: "Freelance" },
                    { id: "FREELANCE_GIG", label: "Quick Gigs" },
                    { id: "BLUE_COLLAR_QUICK", label: "Local" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => search.setListingType(mode.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      search.listingType === mode.id
                        ? "bg-[#062463] text-white"
                        : "bg-[#FAF9F6] text-[#526071] hover:text-[#031233]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-medium text-[#526071]">
                  {search.isLoading
                    ? "Searching..."
                    : `${search.results.length} matching role${search.results.length === 1 ? "" : "s"}`}
                </span>
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="font-bold text-[#062463] hover:text-[#9E6B11] cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Guest Auth Notice if Live Feed Requires Sign-In */}
            {!search.isLoading && search.requiresAuth && (
              <div className="px-5 py-8 sm:px-7">
                <p className="text-sm font-bold text-[#031233]">
                  Sign in to view live roles and apply
                </p>
                <p className="mt-1 text-xs text-[#526071]">
                  Log in with your candidate account to browse active listings and apply in one click.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPendingListing(null);
                    setAuthOpen(true);
                  }}
                  className="mt-4 min-h-[42px] rounded-full bg-[#062463] px-6 text-xs font-bold text-white hover:bg-[#0F3D91] cursor-pointer"
                >
                  Candidate Login
                </button>
              </div>
            )}

            {/* Live Database Result Cards */}
            {search.results.length > 0 && (
              <div className="divide-y divide-[#E7E4DC]/80">
                {search.results.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => openApplyDrawer(item)}
                    className="group px-5 py-5 transition-colors hover:bg-[#FAF9F6] sm:px-7 cursor-pointer"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#526071]">
                          <span className="font-semibold text-[#062463]">
                            {item.listing_type.replaceAll("_", " ")}
                          </span>{" "}
                          • {item.location_city || "Remote / Pan-India"} •{" "}
                          {formatExperience(
                            item.min_exp_months,
                            item.max_exp_months
                          )}
                        </p>

                        <h2 className="mt-1 font-heading text-base font-bold text-[#031233] group-hover:text-[#062463] sm:text-lg">
                          {item.title}
                        </h2>

                        <p className="tabular-figures mt-1 text-xs font-bold text-[#9E6B11] sm:text-sm">
                          {formatMoney(item)}{" "}
                          <span className="font-normal text-[#526071]">
                            • {item.openings_count} Opening
                            {item.openings_count === 1 ? "" : "s"}
                          </span>
                        </p>

                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#526071] sm:text-sm">
                          {item.description}
                        </p>

                        {item.skills_required.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {item.skills_required.slice(0, 5).map((sk) => (
                              <span
                                key={sk}
                                className="rounded-md border border-[#E7E4DC] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-semibold text-[#0B192C]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 self-start sm:self-center">
                        {item.has_applied ? (
                          <span className="inline-flex rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
                            Applied &#10003;
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleApplyNow(item, e)}
                            className="min-h-[40px] rounded-full bg-[#062463] px-5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#0F3D91] cursor-pointer"
                          >
                            Apply Now
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Empty State Recovery */}
            {!search.isLoading &&
              !search.requiresAuth &&
              search.results.length === 0 && (
                <div className="px-5 py-8 sm:px-7">
                  <p className="text-sm font-bold text-[#031233]">
                    No active roles found for{" "}
                    <span className="text-[#9E6B11]">
                      &ldquo;{search.skillQuery || "this filter"}&rdquo;
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#526071]">
                    Try broadening your search terms or explore all open opportunities across India.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      search.setSkillQuery("");
                      search.setCity("ALL");
                      search.setListingType("ALL");
                      search.setWorkMode("");
                      setLocationInput("");
                      setExpBucket("ANY");
                      void search.runSearch(false, 0);
                    }}
                    className="mt-4 rounded-full bg-[#062463] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F3D91] cursor-pointer"
                  >
                    Show All Open Jobs
                  </button>
                </div>
              )}

            {search.hasMore && (
              <div className="border-t border-[#E7E4DC] px-5 py-4 text-center">
                <button
                  type="button"
                  onClick={search.loadMore}
                  disabled={search.isLoadingMore}
                  className="min-h-[40px] rounded-full border border-[#062463]/25 bg-white px-6 text-xs font-bold text-[#062463] transition-colors hover:bg-[#062463] hover:text-white cursor-pointer"
                >
                  {search.isLoadingMore ? "Loading more..." : "Show More Roles"}
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Automatic Bottom Query-Understanding Loader */}
      {(search.isLoading || search.isLoadingMore) && showResults && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-md px-4 pointer-events-none"
        >
          <div className="overflow-hidden rounded-2xl border border-[#D99B26]/50 bg-[#031233]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
            <p className="truncate text-xs font-semibold text-[#F4C95D]">
              Finding matching roles for: {querySummary}
            </p>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div className="animate-w24-scanline h-full w-2/5 rounded-full bg-[#D99B26]" />
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Listing Details & Apply Drawer */}
      {search.selectedListing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex justify-end bg-[#031233]/50 backdrop-blur-xs"
          onClick={() => search.setSelectedListing(null)}
        >
          <div
            className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E7E4DC] pb-4">
              <div>
                <h2 className="font-heading text-xl font-extrabold text-[#031233]">
                  {search.selectedListing.title}
                </h2>
                <p className="mt-1 text-xs text-[#526071]">
                  {search.selectedListing.location_city || "Remote"} •{" "}
                  {formatMoney(search.selectedListing)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => search.setSelectedListing(null)}
                className="rounded-lg border border-[#E7E4DC] px-3 py-1.5 text-xs font-bold text-[#031233] cursor-pointer"
              >
                Close
              </button>
            </div>

            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[#0B192C]">
              {search.selectedListing.description}
            </p>

            <div className="mt-6 border-t border-[#E7E4DC] pt-6">
              {!isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    const current = search.selectedListing;
                    search.setSelectedListing(null);
                    if (current) handleApplyNow(current);
                  }}
                  className="min-h-[46px] w-full rounded-xl bg-[#062463] text-sm font-bold text-white cursor-pointer"
                >
                  Sign In to Apply
                </button>
              ) : search.selectedListing.has_applied ? (
                <p className="rounded-xl bg-emerald-50 p-4 text-center text-xs font-bold text-emerald-800">
                  Application Sent &#10003;
                </p>
              ) : (
                <form onSubmit={submitApplication} className="space-y-4">
                  {search.selectedListing.listing_type ===
                    "FREELANCE_PROJECT" && (
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        required
                        min={100}
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        placeholder="Your Bid (INR)"
                        className="tabular-figures rounded-xl border border-[#E7E4DC] px-3.5 py-2.5 text-sm font-semibold"
                      />
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={estimatedDays}
                        onChange={(e) => setEstimatedDays(e.target.value)}
                        placeholder="Days to Deliver"
                        className="tabular-figures rounded-xl border border-[#E7E4DC] px-3.5 py-2.5 text-sm font-semibold"
                      />
                    </div>
                  )}

                  {search.selectedListing.listing_type === "FREELANCE_GIG" && (
                    <div className="grid grid-cols-3 gap-2">
                      {(["BASIC", "STANDARD", "PREMIUM"] as const).map(
                        (tier) => {
                          const pkg =
                            search.selectedListing?.gig_packages?.[tier];
                          if (!pkg) return null;
                          return (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => setSelectedTier(tier)}
                              className={`rounded-xl border p-3 text-left cursor-pointer ${
                                selectedTier === tier
                                  ? "border-[#062463] bg-[#EEF3FB]"
                                  : "border-[#E7E4DC]"
                              }`}
                            >
                              <p className="text-[10px] font-bold">{tier}</p>
                              <p className="tabular-figures text-xs font-bold">
                                ₹{pkg.price_inr.toLocaleString("en-IN")}
                              </p>
                            </button>
                          );
                        }
                      )}
                    </div>
                  )}

                  {search.selectedListing.screening_questions.map((q) => (
                    <input
                      key={q.id}
                      type="text"
                      required={q.required}
                      placeholder={q.question}
                      value={answers[q.id] || ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#E7E4DC] px-3.5 py-2.5 text-sm"
                    />
                  ))}

                  <textarea
                    rows={3}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Add a short note to the hiring team (optional)..."
                    className="w-full rounded-xl border border-[#E7E4DC] px-3.5 py-2.5 text-sm"
                  />

                  {feedback && (
                    <p
                      className={`rounded-xl p-3 text-xs font-semibold ${
                        feedback.ok
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {feedback.msg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[46px] w-full rounded-xl bg-[#062463] text-sm font-bold text-white disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? "Sending..." : "Send Application"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Candidate Login Modal on Guest "Apply Now" */}
      <QuickAuthModal
        isOpen={authOpen}
        listingTitle={pendingListing?.title}
        onClose={() => {
          setAuthOpen(false);
          setPendingListing(null);
        }}
        onAuthenticated={() => {
          setAuthOpen(false);
          void search.runSearch(false, 0);
          if (pendingListing) {
            const target = pendingListing;
            setPendingListing(null);
            openApplyDrawer(target);
          }
        }}
      />
    </main>
  );
}