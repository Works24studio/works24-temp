"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { EmployerShell } from "@/components/employer/EmployerShell";
import { useAuth } from "@/hooks/useAuth";

export default function EmployerWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, user, isInitializing } = useAuth();

  useEffect(() => {
    if (isInitializing || status === "initializing") return;

    if (status !== "authenticated" || !user) {
      router.replace(`/employer/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    if (user.is_super_admin || user.active_persona === "ADMIN") {
      router.replace("/admin");
      return;
    }

    if (user.active_persona !== "EMPLOYER") {
      router.replace("/employer/login");
    }
  }, [isInitializing, status, user, pathname, router]);

  if (isInitializing || status === "initializing") {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#FAF9F6] pt-16 sm:pt-[72px]">
        <div className="rounded-xl border border-[#DCD7C9] bg-[#FFFFFF] px-6 py-4 text-xs font-bold text-[#031233]">
          Loading Employer Workspace...
        </div>
      </div>
    );
  }

  if (
    status !== "authenticated" ||
    !user ||
    user.active_persona !== "EMPLOYER" ||
    user.is_super_admin
  ) {
    return null;
  }

  return <EmployerShell>{children}</EmployerShell>;
}