"use client";

import React from "react";
import dynamic from "next/dynamic";

const Liquid3DOrb = dynamic(
  () => import("@/components/ui/liquid-3d-orb").then((m) => m.Liquid3DOrb),
  {
    ssr: false,
    loading: () => (
      <div className="h-[220px] w-[220px] rounded-full bg-[#1638FF]/10 blur-2xl animate-pulse" />
    ),
  }
);

export function Landing3DHero() {
  return (
    <div className="relative flex items-center justify-center">
      <div className="relative flex items-center justify-center">
        <div
          className="pointer-events-none absolute inset-4 rounded-full border border-[#0A0B0E]/8"
          aria-hidden="true"
        />
        <div className="animate-float-slow">
          <Liquid3DOrb size={240} />
        </div>
      </div>
    </div>
  );
}
