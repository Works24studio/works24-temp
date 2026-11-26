"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { organizationsApi } from "@/lib/api/organizations";

export default function EmployerAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { status, user, isInitializing } = useAuth();

  useEffect(() => {
    if (isInitializing || status !== "authenticated" || !user) return;

    if (user.is_super_admin || user.active_persona === "ADMIN") {
      router.replace("/admin");
      return;
    }

    if (user.active_persona === "EMPLOYER") {
      void organizationsApi
        .listMine()
        .then((orgs) => {
          const hasActiveOrg = orgs.some((item) => item.status === "ACTIVE");
          router.replace(
            hasActiveOrg ? "/employer/dashboard" : "/onboarding/employer"
          );
        })
        .catch(() => {
          router.replace("/onboarding/employer");
        });
    }
  }, [isInitializing, status, user, router]);

  return (
    <div className="min-h-dvh w-full bg-[#FAF9F6] pt-16 sm:pt-[72px] text-[#0B192C]">
      <div className="mx-auto flex min-h-[calc(100dvh-4.5rem)] w-full max-w-[1160px] items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}