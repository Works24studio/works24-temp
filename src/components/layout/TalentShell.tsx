"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Works24Logo } from "@/components/brand/Works24Logo";
import { FreelanceComingSoonModal } from "@/components/talent/FreelanceComingSoonModal";
import { useAuth } from "@/hooks/useAuth";
import { useTalentStore } from "@/stores/talent-store";

const NAV_ITEMS = [
  { label: "Dashboard & Jobs", href: "/dashboard" },
  { label: "My Applications", href: "/applications" },
  { label: "Full Profile", href: "/profile" },
];

export function TalentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { profile, resetTalentState } = useTalentStore();

  const [freelanceModalOpen, setFreelanceModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isOnboarding = pathname.startsWith("/onboarding");
  const completionPct = profile?.profile_completion_pct ?? 10;

  const handleSignOut = async () => {
    resetTalentState();
    await logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-dvh w-full bg-[#FAF9F6] text-[#0B192C] flex flex-col">
      {/* Persistent Solid Corporate Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#DCD7C9] bg-[#FFFFFF]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Left: Brand + Primary Nav */}
          <div className="flex items-center gap-8">
            <Link
              href={isOnboarding ? "/onboarding/talent" : "/dashboard"}
              aria-label="Works24 Talent Workspace"
              className="inline-flex items-center gap-2.5 select-none"
            >
              <Works24Logo size="sm" showWordmark={false} href="" />
              <span className="font-heading text-lg font-extrabold tracking-tight text-[#031233]">
                WORKS<span className="text-[#9E6B11]">24</span>
              </span>
            </Link>

            {!isOnboarding && (
              <nav
                aria-label="Talent Navigation"
                className="hidden items-center gap-1 md:flex"
              >
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                        isActive
                          ? "bg-[#062463] text-[#FFFFFF]"
                          : "text-[#526071] hover:bg-[#FAF9F6] hover:text-[#031233]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right: Profile Strength + Switch to Freelance Mode + User Menu */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Switch to Freelance Mode (Coming Soon) */}
            <button
              type="button"
              onClick={() => setFreelanceModalOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D99B26] bg-[#FDF8EC] px-3 text-xs font-bold text-[#031233] transition-colors hover:bg-[#D99B26] cursor-pointer"
            >
              <span className="hidden sm:inline">Switch to Freelance Mode</span>
              <span className="sm:hidden">Freelance</span>
              <span className="rounded-sm bg-[#031233] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#F4C95D]">
                Soon
              </span>
            </button>

            {/* Profile Strength Pill */}
            {!isOnboarding && (
              <Link
                href="/profile"
                title="View & improve your profile completion"
                className="hidden items-center gap-1.5 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-[#031233] hover:border-[#062463] lg:inline-flex"
              >
                <span className="text-[#526071]">Profile</span>
                <span className="font-mono font-extrabold text-[#062463]">
                  {completionPct}%
                </span>
              </Link>
            )}

            {/* User Name & Sign Out */}
            <div className="hidden items-center gap-3 border-l border-[#DCD7C9] pl-3 sm:flex">
              <span className="max-w-[130px] truncate text-xs font-bold text-[#031233]">
                {user?.full_name || "Candidate"}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#526071] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
              >
                Sign Out
              </button>
            </div>

            {/* Mobile Nav Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-xs font-bold text-[#031233] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#DCD7C9] bg-[#FFFFFF] px-4 py-4 md:hidden">
            {!isOnboarding && (
              <nav className="flex flex-col gap-1.5">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`rounded-lg px-3.5 py-2.5 text-xs font-bold ${
                        isActive
                          ? "bg-[#062463] text-[#FFFFFF]"
                          : "bg-[#FAF9F6] text-[#031233]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-[#DCD7C9] pt-3">
              <div>
                <p className="text-xs font-bold text-[#031233]">
                  {user?.full_name || "Candidate"}
                </p>
                <p className="font-mono text-[11px] font-semibold text-[#526071]">
                  Profile Strength: {completionPct}%
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#991B1B] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        {children}
      </main>

      <FreelanceComingSoonModal
        isOpen={freelanceModalOpen}
        onClose={() => setFreelanceModalOpen(false)}
      />
    </div>
  );
}