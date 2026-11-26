"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { canSwitchToPersona } from "@/lib/validators/auth";
import { useAuth } from "@/hooks/useAuth";
import { resolvePostAuthDestination } from "@/lib/auth/post-auth-redirect";
import type { PersonaEnum } from "@/types/auth";

const BASE_PERSONAS: Array<{
  value: PersonaEnum;
  label: string;
  description: string;
}> = [
  {
    value: "CANDIDATE",
    label: "Job Seeker",
    description: "Full-time roles & career profile",
  },
  {
    value: "FREELANCER",
    label: "Freelancer",
    description: "Project sprints & service gigs",
  },
  {
    value: "EMPLOYER",
    label: "Employer",
    description: "Hiring workspace & talent search",
  },
];

export function PersonaSwitcher() {
  const router = useRouter();
  const { user, switchPersona } = useAuth();
  const [isSwitching, setIsSwitching] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  if (!user) return null;

  const availableOptions = user.is_super_admin
    ? [
        ...BASE_PERSONAS,
        {
          value: "ADMIN" as PersonaEnum,
          label: "Admin",
          description: "Platform control plane",
        },
      ]
    : BASE_PERSONAS;

  const handleSelectPersona = async (target: PersonaEnum) => {
    if (target === user.active_persona || isSwitching) return;
    setErrorToast(null);

    const gate = canSwitchToPersona(user.email, target, user.is_super_admin);
    if (!gate.allowed) {
      setErrorToast(gate.reason || "Cannot switch to this role.");
      return;
    }

    setIsSwitching(true);
    try {
      const updatedUser = await switchPersona(target);
      const destination = await resolvePostAuthDestination(updatedUser, {
        isNewRegistration: false,
      });
      router.push(destination);
    } catch (err) {
      setErrorToast(
        err instanceof ApiError ? err.detail : "Role switch failed."
      );
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <div className="relative">
      <div
        role="group"
        aria-label="Active workspace role"
        className="inline-flex items-center gap-1 rounded-xl border border-[#E7E4DC] bg-[#FAF9F6] p-1"
      >
        {availableOptions.map((item) => {
          const isActive = user.active_persona === item.value;
          const gate = canSwitchToPersona(
            user.email,
            item.value,
            user.is_super_admin
          );

          return (
            <button
              key={item.value}
              type="button"
              disabled={!gate.allowed || isSwitching}
              title={!gate.allowed ? gate.reason : item.description}
              onClick={() => handleSelectPersona(item.value)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold tracking-wide transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                isActive
                  ? item.value === "ADMIN"
                    ? "bg-[#9E6B11] text-white shadow-2xs"
                    : "bg-[#062463] text-white shadow-2xs"
                  : "text-[#526071] hover:text-[#031233]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {errorToast && (
        <div
          role="alert"
          className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <span>{errorToast}</span>
            <button
              type="button"
              onClick={() => setErrorToast(null)}
              className="font-bold text-amber-800 hover:text-amber-950 cursor-pointer"
            >
              &times;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}