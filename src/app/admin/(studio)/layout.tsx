import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: ReactNode }) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-6">
        <p className="eyebrow text-clay">Chef studio</p>
        <h1 className="mt-1.5 font-display text-[clamp(1.8rem,3.4vw,2.5rem)] leading-none text-forest">
          Your kitchen office
        </h1>
        <p className="mt-2 text-sm text-ink/55">
          Manage recipes and journal posts, then see how the site is doing.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:gap-8">
        <AdminNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
