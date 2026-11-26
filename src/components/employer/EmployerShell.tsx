"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CreateListingModal } from "@/components/employer/CreateListingModal";
import { organizationsApi } from "@/lib/api/organizations";
import { useAuth } from "@/hooks/useAuth";
import type { MyOrgSummaryResponse } from "@/types/organizations";

interface EmployerShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/employer/dashboard",
    label: "Command Center",
    shortLabel: "Dashboard",
    code: "01",
  },
  {
    href: "/employer/jobs",
    label: "Jobs & Sprints",
    shortLabel: "Jobs",
    code: "02",
  },
  {
    href: "/employer/talent-search",
    label: "Search Talent",
    shortLabel: "Resdex",
    code: "03",
  },
  {
    href: "/organizations",
    label: "Company & Team",
    shortLabel: "Company",
    code: "04",
  },
];

export function EmployerShell({ children }: EmployerShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();

  const [activeMembership, setActiveMembership] =
    useState<MyOrgSummaryResponse | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const isOnboardingRoute = pathname.startsWith("/onboarding/employer");

  useEffect(() => {
    if (isOnboardingRoute) return;
    let active = true;

    void organizationsApi
      .listMine()
      .then((orgs) => {
        if (!active) return;
        const found = orgs.find((item) => item.status === "ACTIVE") || null;
        setActiveMembership(found);
      })
      .catch(() => {
        if (active) setActiveMembership(null);
      });

    return () => {
      active = false;
    };
  }, [isOnboardingRoute, pathname]);

  // Keep /onboarding/employer distraction-free without workspace sidebar
  if (isOnboardingRoute) {
    return (
      <div className="min-h-dvh w-full bg-[#FAF9F6] pt-16 sm:pt-[72px] text-[#0B192C]">
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    );
  }

  const org = activeMembership?.org || null;
  const isVerified = org?.verification_status === "VERIFIED";
  const canPostJobs =
    activeMembership?.role === "ORG_OWNER" ||
    activeMembership?.role === "HIRING_MANAGER" ||
    activeMembership?.role === "RECRUITER";

  const isItemActive = (href: string) => {
    if (href === "/employer/jobs") {
      return (
        pathname.startsWith("/employer/jobs") ||
        pathname.startsWith("/employer/ats")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-dvh w-full bg-[#FAF9F6] pt-16 sm:pt-[72px] text-[#0B192C]">
      {/* Mobile Sub-Navigation Bar (< lg) */}
      <div className="sticky top-16 z-30 border-b border-[#DCD7C9] bg-[#FFFFFF] px-4 py-2.5 sm:top-[72px] lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-heading text-xs font-extrabold text-[#031233]">
              {org ? org.brand_name || org.legal_name : "Employer Workspace"}
            </p>
            {org && (
              <p className="font-mono text-[10px] font-bold text-[#526071]">
                @{org.domain} &bull;{" "}
                <span
                  className={isVerified ? "text-[#065F46]" : "text-[#9E6B11]"}
                >
                  {isVerified ? "Verified" : org.verification_status}
                </span>
              </p>
            )}
          </div>

          {org && canPostJobs && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="h-8 shrink-0 rounded-lg bg-[#062463] px-3 text-[11px] font-bold text-[#FFFFFF] cursor-pointer"
            >
              + Post Job
            </button>
          )}
        </div>

        <nav
          aria-label="Mobile recruiter navigation"
          className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`h-8 shrink-0 rounded-lg border px-3 text-xs font-bold leading-8 transition-colors ${
                  active
                    ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                    : "border-[#DCD7C9] bg-[#FAF9F6] text-[#031233]"
                }`}
              >
                {item.shortLabel}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Desktop Split Shell (>= lg) */}
      <div className="mx-auto flex w-full max-w-[1440px]">
        {/* Left Fixed Corporate Sidebar */}
        <aside className="hidden w-[256px] shrink-0 lg:block">
          <div className="sticky top-[72px] flex h-[calc(100dvh-72px)] flex-col justify-between border-r border-[#DCD7C9] bg-[#031233] p-5 text-[#FFFFFF]">
            <div className="space-y-6">
              {/* Company Identity Card */}
              <div className="rounded-xl border border-[#1E3A7A] bg-[#062463] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                      isVerified
                        ? "border-[#059669] bg-[#065F46] text-[#ECFDF5]"
                        : "border-[#D99B26] bg-[#031233] text-[#F4C95D]"
                    }`}
                  >
                    {isVerified
                      ? "Verified ✓"
                      : org?.verification_status || "Pending"}
                  </span>
                  {activeMembership && (
                    <span className="font-mono text-[10px] font-bold text-[#CBD5E1]">
                      {activeMembership.role.replace("_", " ")}
                    </span>
                  )}
                </div>

                <p className="mt-2.5 truncate font-heading text-sm font-extrabold text-[#FFFFFF]">
                  {org
                    ? org.brand_name || org.legal_name
                    : "Company Workspace"}
                </p>
                {org && (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#CBD5E1]">
                    @{org.domain}
                  </p>
                )}
              </div>

              {/* Primary Navigation */}
              <nav aria-label="Recruiter workspace navigation" className="space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const active = isItemActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between rounded-xl border-l-4 px-3.5 py-2.5 text-xs font-bold transition-colors ${
                        active
                          ? "border-[#D99B26] bg-[#062463] text-[#FFFFFF]"
                          : "border-transparent text-[#CBD5E1] hover:bg-[#062463]/60 hover:text-[#FFFFFF]"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px] opacity-60">
                        {item.code}
                      </span>
                    </Link>
                  );
                })}
              </nav>

              {/* Global Post Job Trigger */}
              {org && canPostJobs && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="h-11 w-full rounded-xl bg-[#D99B26] px-4 text-xs font-extrabold text-[#031233] transition-colors hover:bg-[#C48418] cursor-pointer"
                >
                  + Post New Job / Sprint
                </button>
              )}
            </div>

            {/* Bottom Recruiter Identity & Quick Switch */}
            <div className="space-y-3 border-t border-[#1E3A7A] pt-4 text-xs">
              <div className="min-w-0">
                <p className="truncate font-bold text-[#FFFFFF]">
                  {user?.full_name}
                </p>
                <p className="truncate text-[11px] text-[#CBD5E1]">
                  {user?.email}
                </p>
              </div>

              <Link
                href="/jobs"
                className="block rounded-lg border border-[#1E3A7A] px-3 py-2 text-center text-[11px] font-bold text-[#F4C95D] hover:bg-[#062463]"
              >
                View Public Job Board &rarr;
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content Area */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Global Quick-Create Requisition Modal */}
      {org && (
        <CreateListingModal
          orgId={org.id}
          isOrgVerified={isVerified}
          isOpen={composerOpen}
          onClose={() => setComposerOpen(false)}
          onCreated={() => {
            router.push("/employer/jobs");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}