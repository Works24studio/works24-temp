"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { resolvePostAuthDestination } from "@/lib/auth/post-auth-redirect";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { status, user } = useAuth();

  useEffect(() => {
    if (status === "authenticated" && user) {
      void resolvePostAuthDestination(user).then((dest) => {
        router.replace(dest);
      });
    }
  }, [status, user, router]);

  return (
    <main className="min-h-dvh w-full bg-[#FAF9F6] text-[#0B192C] flex items-start justify-center px-4 pt-24 pb-12 sm:px-6 sm:pt-28 sm:pb-16 lg:items-center lg:pt-24">
      <div className="w-full max-w-[960px]">{children}</div>
    </main>
  );
}