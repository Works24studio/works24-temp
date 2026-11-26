"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Works24Logo } from "@/components/brand/Works24Logo";
import { useAuth } from "@/hooks/useAuth";

interface NavbarProps {
  onOpenAuth?: (mode: "LOGIN" | "REGISTER") => void;
}

const JOBS_BY_CATEGORY = [
  { label: "Full-Time Careers", href: "/jobs?type=FULL_TIME" },
  { label: "Remote & Work From Home", href: "/jobs?mode=REMOTE" },
  { label: "Freelance Sprints", href: "/jobs?type=FREELANCE_PROJECT" },
  { label: "Packaged Service Gigs", href: "/jobs?type=FREELANCE_GIG" },
  { label: "Hyperlocal Direct Jobs", href: "/jobs?type=BLUE_COLLAR_QUICK" },
];

const JOBS_BY_INDUSTRY = [
  { label: "Software & IT Engineering", href: "/jobs?skill=software" },
  { label: "Data Science & Analytics", href: "/jobs?skill=data" },
  { label: "Product, UI & UX Design", href: "/jobs?skill=design" },
  { label: "Marketing & Growth", href: "/jobs?skill=marketing" },
  { label: "Finance, HR & Operations", href: "/jobs?skill=operations" },
];

export function Navbar({ onOpenAuth }: NavbarProps) {
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [jobsMenuOpen, setJobsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileJobsOpen, setMobileJobsOpen] = useState(false);

  const jobsDropdownRef = useRef<HTMLDivElement>(null);

  const isTalentWorkspace =
    isAuthenticated &&
    user &&
    (user.active_persona === "CANDIDATE" ||
      user.active_persona === "FREELANCER");

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 14);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setJobsMenuOpen(false);
    setMobileMenuOpen(false);
    setMobileJobsOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        jobsDropdownRef.current &&
        !jobsDropdownRef.current.contains(e.target as Node)
      ) {
        setJobsMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setJobsMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Always solid white on workspace routes like /jobs, /dashboard, /applications, /profile
  const isSolidRoute =
    pathname?.startsWith("/jobs") ||
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/applications") ||
    pathname?.startsWith("/profile");

  const isNavSolid = isScrolled || mobileMenuOpen || isSolidRoute;

  const isActiveLink = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ease-out ${
        isNavSolid
          ? "bg-white/95 border-b border-[#E7E4DC] shadow-[0_8px_28px_-10px_rgba(6,36,99,0.10)] backdrop-blur-md"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto grid h-16 sm:h-[72px] w-full max-w-[1440px] grid-cols-2 lg:grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6 lg:px-8"
      >
        {/* Left: Containerless Logo + Brand Wordmark */}
        <div className="flex items-center justify-start">
          <Link
            href="/"
            aria-label="Works24 Home"
            className="inline-flex min-w-0 items-center gap-2.5 select-none group"
          >
            <Works24Logo size="sm" showWordmark={false} href="" />
            <span className="font-heading text-lg sm:text-xl font-extrabold tracking-tight text-[#031233] transition-opacity group-hover:opacity-90">
              WORKS<span className="text-[#D99B26]">24</span>
            </span>
          </Link>
        </div>

        {/* Center: Primary Navigation Links (Desktop) */}
        <div className="hidden lg:flex items-center justify-center gap-1">
          {!isTalentWorkspace && (
            <Link
              href="/about"
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                isActiveLink("/about")
                  ? "bg-[#EEF3FB] text-[#062463]"
                  : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
              }`}
            >
              About
            </Link>
          )}

          {/* Jobs Dropdown Trigger + Mega Sub-Menu */}
          <div
            ref={jobsDropdownRef}
            className="relative"
            onMouseEnter={() => setJobsMenuOpen(true)}
            onMouseLeave={() => setJobsMenuOpen(false)}
          >
            <button
              type="button"
              aria-expanded={jobsMenuOpen}
              aria-haspopup="true"
              onClick={() => setJobsMenuOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                jobsMenuOpen || isActiveLink("/jobs")
                  ? "bg-[#EEF3FB] text-[#062463]"
                  : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
              }`}
            >
              <span>Jobs</span>
              <span
                aria-hidden="true"
                className={`text-[10px] leading-none transition-transform duration-200 ${
                  jobsMenuOpen ? "rotate-180 text-[#9E6B11]" : "text-[#526071]"
                }`}
              >
                &#9662;
              </span>
            </button>

            {/* Jobs Sub-Menu: Jobs by Category | Jobs by Industry */}
            <div
              className={`absolute left-1/2 top-full pt-2.5 -translate-x-1/2 transition-all duration-200 ease-out ${
                jobsMenuOpen
                  ? "opacity-100 translate-y-0 pointer-events-auto"
                  : "opacity-0 -translate-y-1.5 pointer-events-none"
              }`}
            >
              <div className="w-[540px] rounded-2xl border border-[#E7E4DC] bg-white p-5 shadow-[0_24px_54px_-12px_rgba(3,18,51,0.18)]">
                <div className="grid grid-cols-2 divide-x divide-[#E7E4DC]">
                  <div className="pr-5">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#9E6B11]">
                      Jobs by Category
                    </p>
                    <ul className="space-y-1">
                      {JOBS_BY_CATEGORY.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setJobsMenuOpen(false)}
                            className="block rounded-lg px-2.5 py-2 text-xs font-semibold text-[#0B192C] transition-colors hover:bg-[#EEF3FB] hover:text-[#062463]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pl-5">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#9E6B11]">
                      Jobs by Industry
                    </p>
                    <ul className="space-y-1">
                      {JOBS_BY_INDUSTRY.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setJobsMenuOpen(false)}
                            className="block rounded-lg px-2.5 py-2 text-xs font-semibold text-[#0B192C] transition-colors hover:bg-[#EEF3FB] hover:text-[#062463]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E7E4DC] pt-3">
                  <span className="text-[11px] font-medium text-[#526071]">
                    Explore full-time, freelance &amp; direct openings
                  </span>
                  <Link
                    href="/jobs"
                    onClick={() => setJobsMenuOpen(false)}
                    className="text-xs font-bold text-[#062463] hover:text-[#9E6B11]"
                  >
                    View All Jobs &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {isTalentWorkspace ? (
            <>
              <Link
                href="/dashboard"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActiveLink("/dashboard")
                    ? "bg-[#EEF3FB] text-[#062463]"
                    : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/applications"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActiveLink("/applications")
                    ? "bg-[#EEF3FB] text-[#062463]"
                    : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                }`}
              >
                My Applications
              </Link>
              <Link
                href="/profile"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActiveLink("/profile")
                    ? "bg-[#EEF3FB] text-[#062463]"
                    : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                }`}
              >
                Profile
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/companies"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActiveLink("/companies")
                    ? "bg-[#EEF3FB] text-[#062463]"
                    : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                }`}
              >
                Companies
              </Link>

              <Link
                href="/contact"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActiveLink("/contact")
                    ? "bg-[#EEF3FB] text-[#062463]"
                    : "text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                }`}
              >
                Contact Us
              </Link>
            </>
          )}
        </div>

        {/* Right: Auth Action Buttons + Mobile Menu Toggle */}
        <div className="flex items-center justify-end gap-2 sm:gap-2.5">
          {isAuthenticated && user ? (
            <>
              <Link
                href={
                  user.active_persona === "EMPLOYER"
                    ? "/organizations"
                    : user.active_persona === "ADMIN"
                      ? "/admin"
                      : "/profile"
                }
                className="hidden sm:inline-flex h-10 items-center gap-2 rounded-full border border-[#E7E4DC] bg-white px-4 text-xs font-bold text-[#062463] shadow-2xs transition-colors hover:border-[#D99B26]"
              >
                <span className="h-2 w-2 rounded-full bg-[#D99B26]" />
                <span className="max-w-[130px] truncate">{user.full_name}</span>
              </Link>

              <button
                type="button"
                onClick={() => void logout()}
                className="hidden sm:inline-flex h-10 items-center justify-center rounded-full border border-[#062463]/25 bg-white px-4.5 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] hover:bg-[#FAF9F6] cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              {onOpenAuth ? (
                <button
                  type="button"
                  onClick={() => onOpenAuth("LOGIN")}
                  className={`inline-flex h-9 sm:h-10 items-center justify-center rounded-full border px-4 sm:px-5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    isNavSolid
                      ? "border-[#062463]/25 bg-white text-[#062463] hover:border-[#062463] hover:bg-[#EEF3FB]/60"
                      : "border-[#062463]/20 bg-white/85 text-[#062463] backdrop-blur-xs hover:bg-white hover:border-[#062463]"
                  }`}
                >
                  Login
                </button>
              ) : (
                <Link
                  href="/login"
                  className={`inline-flex h-9 sm:h-10 items-center justify-center rounded-full border px-4 sm:px-5 text-xs sm:text-sm font-bold transition-all ${
                    isNavSolid
                      ? "border-[#062463]/25 bg-white text-[#062463] hover:border-[#062463] hover:bg-[#EEF3FB]/60"
                      : "border-[#062463]/20 bg-white/85 text-[#062463] backdrop-blur-xs hover:bg-white hover:border-[#062463]"
                  }`}
                >
                  Login
                </Link>
              )}

              <Link
                href="/register"
                className="inline-flex h-9 sm:h-10 items-center justify-center rounded-full bg-[#062463] px-4 sm:px-6 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0F3D91]"
              >
                Register
              </Link>
            </>
          )}

          {/* Mobile Hamburger Button (< 1024px) */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#E7E4DC] bg-white text-[#031233] transition-colors hover:border-[#062463] lg:hidden cursor-pointer"
          >
            <span className="sr-only">Toggle navigation</span>
            <div className="flex w-4 flex-col items-center justify-center gap-1">
              <span
                className={`h-0.5 w-4 rounded-full bg-[#031233] transition-transform duration-200 ${
                  mobileMenuOpen ? "translate-y-1.5 rotate-45" : ""
                }`}
              />
              <span
                className={`h-0.5 w-4 rounded-full bg-[#031233] transition-opacity duration-200 ${
                  mobileMenuOpen ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`h-0.5 w-4 rounded-full bg-[#031233] transition-transform duration-200 ${
                  mobileMenuOpen ? "-translate-y-1.5 -rotate-45" : ""
                }`}
              />
            </div>
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E7E4DC] bg-white px-4 pb-6 pt-3 shadow-xl lg:hidden">
          <div className="mx-auto max-w-2xl space-y-1">
            {!isTalentWorkspace && (
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
              >
                About
              </Link>
            )}

            {/* Collapsible Mobile Jobs Submenu */}
            <div className="rounded-xl">
              <button
                type="button"
                aria-expanded={mobileJobsOpen}
                onClick={() => setMobileJobsOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463] cursor-pointer"
              >
                <span>Jobs</span>
                <span
                  className={`text-xs transition-transform duration-200 ${
                    mobileJobsOpen ? "rotate-180 text-[#9E6B11]" : "text-[#526071]"
                  }`}
                >
                  &#9662;
                </span>
              </button>

              {mobileJobsOpen && (
                <div className="mt-1 space-y-4 rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] p-4">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9E6B11]">
                      Jobs by Category
                    </p>
                    <ul className="space-y-1">
                      {JOBS_BY_CATEGORY.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block rounded-lg py-1.5 text-xs font-semibold text-[#0B192C] hover:text-[#062463]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-[#E7E4DC] pt-3">
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9E6B11]">
                      Jobs by Industry
                    </p>
                    <ul className="space-y-1">
                      {JOBS_BY_INDUSTRY.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block rounded-lg py-1.5 text-xs font-semibold text-[#0B192C] hover:text-[#062463]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {isTalentWorkspace ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                >
                  Dashboard
                </Link>
                <Link
                  href="/applications"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                >
                  My Applications
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                >
                  Profile
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/companies"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                >
                  Companies
                </Link>

                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#FAF9F6] hover:text-[#062463]"
                >
                  Contact Us
                </Link>
              </>
            )}

            {/* Mobile Account / Auth Actions */}
            <div className="mt-4 border-t border-[#E7E4DC] pt-4">
              {isAuthenticated && user ? (
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={
                      user.active_persona === "EMPLOYER"
                        ? "/organizations"
                        : user.active_persona === "ADMIN"
                          ? "/admin"
                          : "/profile"
                    }
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-[#062463]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#D99B26]" />
                    <span>{user.full_name}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void logout();
                    }}
                    className="h-9 rounded-full border border-[#062463]/25 px-4 text-xs font-bold text-[#031233] cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-10 items-center justify-center rounded-full border border-[#062463]/30 bg-white text-xs font-bold text-[#062463]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-10 items-center justify-center rounded-full bg-[#062463] text-xs font-bold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}