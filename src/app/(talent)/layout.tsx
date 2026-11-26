"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useTalentStore } from "@/stores/talent-store";

export default function TalentWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, user, isInitializing } = useAuth();
  const fetchProfile = useTalentStore((state) => state.fetchProfile);

  useEffect(() => {
    if (isInitializing || status === "initializing") return;

    if (status !== "authenticated" || !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    if (user.is_super_admin || user.active_persona === "ADMIN") {
      router.replace("/admin");
      return;
    }

    if (user.active_persona === "EMPLOYER") {
      router.replace("/organizations");
      return;
    }

    void fetchProfile();
  }, [isInitializing, status, user, pathname, router, fetchProfile]);

  if (isInitializing || status === "initializing") {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#FAF9F6] pt-16 sm:pt-[72px]">
        <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] px-6 py-4 text-xs font-bold text-[#031233]">
          Loading Candidate Workspace...
        </div>
      </div>
    );
  }

  if (
    status !== "authenticated" ||
    !user ||
    user.active_persona === "EMPLOYER" ||
    user.active_persona === "ADMIN"
  ) {
    return null;
  }

  return (
    <div className="min-h-dvh w-full bg-[#FAF9F6] pt-16 sm:pt-[72px] text-[#0B192C]">
      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}