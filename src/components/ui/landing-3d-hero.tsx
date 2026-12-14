"use client";

import React from "react";
import dynamic from "next/dynamic";

const Liquid3DOrb = dynamic(
  () => import("@/components/ui/liquid-3d-orb").then((m) => m.Liquid3DOrb),
  {
    ssr: false,
    loading: () => (
      <div className="h-[220px] w-[220px] rounded-full bg-[var(--accent-primary-subtle)] blur-2xl opacity-60 animate-pulse" />
    ),
  }
);

export function Landing3DHero() {
  return (
    <div className="relative flex items-center justify-center -mb-4">
      <div className="animate-float-slow">
        <Liquid3DOrb size={240} />
      </div>
    </div>
  );
}
