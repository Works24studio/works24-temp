import Link from "next/link";
import { Works24Logo } from "@/components/brand/Works24Logo";

const FOOTER_SECTIONS = [
  {
    title: "Find Work",
    links: [
      { label: "Full-Time Jobs", href: "/?type=FULL_TIME" },
      { label: "Freelance Projects", href: "/?type=FREELANCE_PROJECT" },
      { label: "Fixed-Price Gigs", href: "/?type=FREELANCE_GIG" },
      { label: "Local Direct Jobs", href: "/?type=BLUE_COLLAR_QUICK" },
      { label: "Work From Home", href: "/?mode=REMOTE" },
    ],
  },
  {
    title: "For You",
    links: [
      { label: "Create Free Account", href: "/register" },
      { label: "Offer Freelance Services", href: "/register?persona=FREELANCER" },
      { label: "Hire Talent", href: "/register?persona=EMPLOYER" },
      { label: "Post a Job", href: "/organizations" },
      { label: "Search Resumes", href: "/organizations" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Companies", href: "/companies" },
      { label: "Contact Us", href: "/contact" },
      { label: "Help Center", href: "/help" },
    ],
  },
  {
    title: "Help & Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Company Verification", href: "/verification-policy" },
      { label: "Fraud Alert", href: "/fraud-alert" },
      { label: "Report an Issue", href: "/report-issue" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="w-full border-t border-[#102654] bg-[#031233] text-[#F8FAFC]">
      <div className="mx-auto w-full max-w-7xl px-4 pt-14 pb-10 sm:px-6 lg:px-12 lg:pt-16">
        {/* Top Directory Grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand & Social Column (Left 4 Cols) */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              aria-label="Works24 Home"
              className="inline-flex items-center gap-3.5 select-none"
            >
              {/* White Logo Container */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-1.5">
                <Works24Logo size="sm" showWordmark={false} href="" />
              </div>

              <span className="font-heading text-xl font-extrabold tracking-tight text-[#FFFFFF]">
                WORKS<span className="text-[#D99B26]">24</span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
              Find verified full-time jobs, freelance projects, and local work
              across India on one trusted platform.
            </p>

            {/* Social Links with Clean SVG Icons */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFFFFF]">
                Follow Us
              </p>
              <div className="mt-3 flex items-center gap-3">
                {/* LinkedIn */}
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Works24 on LinkedIn"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#062463] text-[#FFFFFF] transition-colors hover:bg-[#D99B26] hover:text-[#031233]"
                >
                  <svg
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                  </svg>
                </a>

                {/* X (Twitter) */}
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Works24 on X"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#062463] text-[#FFFFFF] transition-colors hover:bg-[#D99B26] hover:text-[#031233]"
                >
                  <svg
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>

                {/* Instagram */}
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Works24 on Instagram"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#062463] text-[#FFFFFF] transition-colors hover:bg-[#D99B26] hover:text-[#031233]"
                >
                  <svg
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
                  </svg>
                </a>

                {/* Facebook */}
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Works24 on Facebook"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#062463] text-[#FFFFFF] transition-colors hover:bg-[#D99B26] hover:text-[#031233]"
                >
                  <svg
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* 4 Simple Navigation Columns (Right 8 Cols) */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {FOOTER_SECTIONS.map((section) => (
              <div key={section.title}>
                <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#D99B26]">
                  {section.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#FFFFFF] sm:text-[13px]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Legal & VAM Capital Advisors Line (No Container) */}
        <div className="mt-12 border-t border-[#102654] pt-7">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-[#94A3B8]">
              &copy; 2026 Works24. All rights reserved. All trademarks belong
              to their respective owners.
            </p>

            <p className="text-xs text-[#CBD5E1]">
              Owned by{" "}
              <a
                href="https://vamcapital.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#D99B26] underline decoration-[#D99B26] underline-offset-4 transition-colors hover:text-[#F4C95D]"
              >
                VAM Capital Advisors Pvt Ltd
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}