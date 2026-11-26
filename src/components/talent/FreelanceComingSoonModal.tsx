"use client";

import { useEffect } from "react";
import { useTalentStore } from "@/stores/talent-store";

interface FreelanceComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const UPCOMING_CAPABILITIES = [
  {
    title: "Fixed-Scope Project Sprints",
    detail:
      "Bid directly on vetted enterprise engineering, design, and operations sprints.",
  },
  {
    title: "Packaged Service Gigs",
    detail:
      "Publish Basic, Standard, and Premium deliverables with clear turnaround times.",
  },
  {
    title: "Escrow-Protected UPI & Bank Payouts",
    detail:
      "Milestone funds are secured upfront and released directly upon delivery approval.",
  },
];

export function FreelanceComingSoonModal({
  isOpen,
  onClose,
}: FreelanceComingSoonModalProps) {
  const { freelanceNotifyJoined, joinFreelanceWaitlist } = useTalentStore();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-freelance-soon-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#031233] bg-opacity-75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-md border border-[#D99B26] bg-[#D99B26] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#031233]">
              Coming Soon
            </span>
            <h2
              id="w24-freelance-soon-title"
              className="mt-2.5 font-heading text-xl font-extrabold tracking-tight text-[#031233] sm:text-2xl"
            >
              Works24 Freelance Mode
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-[#031233] transition-colors hover:border-[#062463] hover:bg-[#062463] hover:text-[#FFFFFF] cursor-pointer"
          >
            Close
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#526071] sm:text-sm">
          We are finalizing the Freelancer Storefront and Escrow workspace. Your
          existing Works24 profile, skills, and verified credentials will carry
          over automatically—no second account required.
        </p>

        {/* Feature Preview List */}
        <div className="mt-5 space-y-2.5">
          {UPCOMING_CAPABILITIES.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] p-3.5"
            >
              <p className="text-xs font-bold text-[#031233]">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#526071]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Waitlist Action */}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {freelanceNotifyJoined ? (
            <div className="w-full rounded-lg border border-[#059669] bg-[#ECFDF5] px-4 py-2.5 text-center text-xs font-bold text-[#065F46]">
              Early Access Registered &#10003; — We will notify you on launch.
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={joinFreelanceWaitlist}
                className="h-11 w-full rounded-lg bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#0F3D91] cursor-pointer sm:flex-1"
              >
                Notify Me When Freelance Launches
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-4 text-xs font-bold text-[#526071] hover:border-[#031233] hover:text-[#031233] cursor-pointer"
              >
                Back to Jobs
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}