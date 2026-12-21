import React, { ReactNode } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { DashboardShell } from "@/components/features/dashboard/dashboard-shell";
import { DemoSessionGuard } from "@/components/features/common/demo-session-guard";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);

  if (session?.user) {
    return <DashboardShell>{children}</DashboardShell>;
  }

  return (
    <DemoSessionGuard>
      <DashboardShell>{children}</DashboardShell>
    </DemoSessionGuard>
  );
}
