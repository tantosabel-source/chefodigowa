import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminFooter, AdminTopbar } from "@/components/admin/admin-chrome";

export const metadata: Metadata = {
  title: { default: "Chef studio", template: "%s · Chef studio" },
  description: "Private content workspace for Chefodigowa.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <AdminTopbar />
      <div className="flex-1">{children}</div>
      <AdminFooter />
    </div>
  );
}
