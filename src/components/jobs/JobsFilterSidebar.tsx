"use client";

import type { ListingTypeEnum, WorkModeEnum } from "@/types/listings";

export interface JobsFilterState {
  listingType: "ALL" | ListingTypeEnum;
  workMode: "" | WorkModeEnum;
  minBudget: number | undefined;
  selectedSkills: string[];
  nearMeActive: boolean;
  radiusKm: number;
}

interface JobFiltersSidebarProps {
  filters: JobsFilterState;
  onChange: (patch: Partial<JobsFilterState>) => void;
  onReset: () => void;
  onToggleNearMe: () => void;
  geoError: string | null;
  activeFilterCount: number;
}

const OPPORTUNITY_TYPES: Array<{
  id: "ALL" | ListingTypeEnum;
  label: string;
  hint: string;
}> = [
  { id: "ALL", label: "All Opportunities", hint: "Full-time, freelance & local" },
  { id: "FULL_TIME", label: "Full-Time Careers", hint: "Salaried enterprise roles" },
  { id: "FREELANCE_PROJECT", label: "Freelance Sprints", hint: "Fixed & hourly deliverables" },
  { id: "FREELANCE_GIG", label: "Service Gigs", hint: "Packaged fixed-tier scope" },
  { id: "BLUE_COLLAR_QUICK", label: "Local Direct", hint: "Immediate on-ground hiring" },
];

const WORK_MODES: Array<{ id: "" | WorkModeEnum; label: string }> = [
  { id: "", label: "Any Mode" },
  { id: "ONSITE", label: "On-site" },
  { id: "HYBRID", label: "Hybrid" },
  { id: "REMOTE", label: "Remote" },
];

const BUDGET_PRESETS: Array<{ label: string; value: number | undefined }> = [
  { label: "Any Compensation", value: undefined },
  { label: "₹25,000+ (Projects / Monthly)", value: 25_000 },
  { label: "₹3,00,000+ (₹3L+ Annual)", value: 300_000 },
  { label: "₹6,00,000+ (₹6L+ Annual)", value: 600_000 },
  { label: "₹12,00,000+ (₹12L+ Annual)", value: 1_200_000 },
  { label: "₹24,00,000+ (₹24L+ Annual)", value: 2_400_000 },
];

const POPULAR_SKILLS = [
  "python",
  "fastapi",
  "react",
  "typescript",
  "postgresql",
  "node.js",
  "product design",
  "data analysis",
  "sales",
  "operations",
];

export function JobFiltersSidebar({
  filters,
  onChange,
  onReset,
  onToggleNearMe,
  geoError,
  activeFilterCount,
}: JobFiltersSidebarProps) {
  const toggleSkill = (skill: string) => {
    const exists = filters.selectedSkills.includes(skill);
    const next = exists
      ? filters.selectedSkills.filter((s) => s !== skill)
      : [...filters.selectedSkills, skill];
    onChange({ selectedSkills: next });
  };

  return (
    <aside aria-label="Job search filters" className="w-full space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between border-b border-[#DCD7C9] pb-3">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-xs font-extrabold uppercase tracking-[0.14em] text-[#031233]">
            Filters
          </h2>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#062463] px-1.5 font-mono text-[10px] font-bold text-[#FFFFFF]">
              {activeFilterCount}
            </span>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="min-h-8 px-1 text-xs font-bold text-[#9E6B11] underline decoration-[#D99B26] underline-offset-2 hover:text-[#031233] cursor-pointer"
          >
            Reset All
          </button>
        )}
      </div>

      {/* Section 1: Opportunity Type */}
      <fieldset className="space-y-2">
        <legend className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
          Job Type
        </legend>
        <div className="mt-2 space-y-2">
          {OPPORTUNITY_TYPES.map((item) => {
            const active = filters.listingType === item.id;
            return (
              <label
                key={item.id}
                className={`flex min-h-12 items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                  active
                    ? "border-[#062463] bg-[#EEF3FB]"
                    : "border-[#DCD7C9] bg-[#FFFFFF] hover:border-[#062463]"
                }`}
              >
                <input
                  type="radio"
                  name="w24-listing-type"
                  checked={active}
                  onChange={() => onChange({ listingType: item.id })}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#062463] cursor-pointer"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-[#031233]">
                    {item.label}
                  </span>
                  <span className="block text-[11px] text-[#526071]">
                    {item.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Section 2: Work Mode */}
      <fieldset className="border-t border-[#DCD7C9] pt-4">
        <legend className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
          Work Mode
        </legend>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {WORK_MODES.map((wm) => {
            const active = filters.workMode === wm.id;
            return (
              <button
                key={wm.id || "ANY"}
                type="button"
                onClick={() => onChange({ workMode: wm.id })}
                className={`h-10 rounded-lg border px-2.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                    : "border-[#DCD7C9] bg-[#FFFFFF] text-[#526071] hover:border-[#062463] hover:text-[#031233]"
                }`}
              >
                {wm.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Section 3: Hyperlocal PostGIS Radius */}
      <div className="border-t border-[#DCD7C9] pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
            Hyperlocal Radius
          </span>
          <button
            type="button"
            onClick={onToggleNearMe}
            className={`min-h-8 rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              filters.nearMeActive
                ? "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
                : "border-[#DCD7C9] bg-[#FFFFFF] text-[#062463] hover:border-[#062463]"
            }`}
          >
            {filters.nearMeActive ? "GPS Active" : "Use My Location"}
          </button>
        </div>

        {filters.nearMeActive && (
          <div className="mt-3 rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#031233]">
              <span>Search Distance</span>
              <span className="font-mono text-[#062463]">
                {filters.radiusKm} km
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={150}
              step={5}
              value={filters.radiusKm}
              onChange={(e) => onChange({ radiusKm: Number(e.target.value) })}
              className="mt-2.5 h-2 w-full accent-[#062463] cursor-pointer"
            />
          </div>
        )}

        {geoError && (
          <p className="mt-1.5 text-[11px] font-semibold text-[#991B1B]">
            {geoError}
          </p>
        )}
      </div>

      {/* Section 4: Minimum Compensation */}
      <fieldset className="border-t border-[#DCD7C9] pt-4">
        <legend className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
          Minimum Compensation
        </legend>
        <div className="mt-2 space-y-1">
          {BUDGET_PRESETS.map((preset) => {
            const active = filters.minBudget === preset.value;
            return (
              <label
                key={preset.label}
                className="flex min-h-9 items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-[#FFFFFF] cursor-pointer"
              >
                <input
                  type="radio"
                  name="w24-min-budget"
                  checked={active}
                  onChange={() => onChange({ minBudget: preset.value })}
                  className="h-4 w-4 shrink-0 accent-[#062463] cursor-pointer"
                />
                <span className={active ? "font-bold text-[#062463]" : ""}>
                  {preset.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Section 5: Verified Skill Facets */}
      <fieldset className="border-t border-[#DCD7C9] pt-4">
        <legend className="text-[11px] font-extrabold uppercase tracking-wider text-[#526071]">
          Skills
        </legend>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {POPULAR_SKILLS.map((skill) => {
            const selected = filters.selectedSkills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  selected
                    ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                    : "border-[#DCD7C9] bg-[#FFFFFF] text-[#0B192C] hover:border-[#062463]"
                }`}
              >
                {skill}
              </button>
            );
          })}
        </div>
      </fieldset>
    </aside>
  );
}