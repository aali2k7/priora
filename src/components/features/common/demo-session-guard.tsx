"use client";

import React, { ReactNode, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

const emptySubscribe = () => () => {};

function getDemoSnapshot(): boolean {
  return localStorage.getItem("priora-demo-session") === "true";
}

function getServerSnapshot(): boolean {
  return false;
}

export function DemoSessionGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const isDemo = useSyncExternalStore(emptySubscribe, getDemoSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!getDemoSnapshot()) {
      router.replace("/login");
    }
  }, [router]);

  if (!isDemo) return null;
  return <>{children}</>;
}
