"use client";

import type { ApplicationStatusEnum } from "@/types/listings";

interface ApplicationProgressRailProps {
  status: ApplicationStatusEnum;
}

const PIPELINE_STEPS: Array<{
  key: ApplicationStatusEnum;
  label: string;
}> = [
  { key: "APPLIED", label: "Applied" },
  { key: "VIEWED", label: "Viewed" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "INTERVIEW", label: "Interview" },
  { key: "OFFERED", label: "Offered" },
  { key: "HIRED", label: "Hired" },
];

export function ApplicationProgressRail({
  status,
}: ApplicationProgressRailProps) {
  const isTerminalNegative = status === "REJECTED" || status === "WITHDRAWN";

  const activeStepIndex = isTerminalNegative
    ? 0
    : Math.max(
        0,
        PIPELINE_STEPS.findIndex((s) => s.key === status)
      );

  if (isTerminalNegative) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs">
        <span className="font-bold text-[#991B1B]">
          {status === "REJECTED"
            ? "Application closed — Not selected for this role"
            : "You withdrew this application"}
        </span>
        <span className="shrink-0 font-mono text-[11px] font-bold uppercase text-[#991B1B]">
          Closed
        </span>
      </div>
    );
  }

  return (
    <div
      aria-label={`Hiring progress: ${PIPELINE_STEPS[activeStepIndex]?.label || status}`}
      className="grid grid-cols-3 gap-2 sm:grid-cols-6"
    >
      {PIPELINE_STEPS.map((step, idx) => {
        const isCompleted = idx < activeStepIndex;
        const isCurrent = idx === activeStepIndex;

        return (
          <div
            key={step.key}
            className={`rounded-lg border px-2.5 py-2 text-center transition-colors ${
              isCurrent
                ? "border-[#062463] bg-[#062463] text-[#FFFFFF]"
                : isCompleted
                  ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                  : "border-[#DCD7C9] bg-[#FAF9F6] text-[#526071]"
            }`}
          >
            <p className="font-mono text-[10px] font-bold opacity-80">
              {isCompleted ? "✓" : `0${idx + 1}`}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-bold">
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}