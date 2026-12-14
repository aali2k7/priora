"use client";

import React, { useEffect, useState } from "react";
import { Wifi, RefreshCw } from "lucide-react";

interface NetworkAwareLoaderProps {
  title?: string;
  onRetry?: () => void;
}

export function NetworkAwareLoader({
  title = "Loading workspace...",
  onRetry,
}: NetworkAwareLoaderProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const isSlowNetwork = elapsedSec >= 3;
  const isVerySlow = elapsedSec >= 9;

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6 animate-enter">
      {/* Crisp Apple-style Shimmer Skeleton */}
      <div className="glass-card rounded-3xl p-7 space-y-3">
        <div className="h-4 w-28 rounded-full skeleton-shimmer" />
        <div className="h-8 w-2/3 rounded-xl skeleton-shimmer" />
        <div className="h-4 w-1/2 rounded-lg skeleton-shimmer" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card rounded-2xl p-5 space-y-2.5">
            <div className="h-3 w-16 rounded-full skeleton-shimmer" />
            <div className="h-7 w-12 rounded-lg skeleton-shimmer" />
          </div>
        ))}
      </div>

      {/* Adaptive Slow-Connection Feedback */}
      <div className="flex flex-col items-center justify-center pt-2 text-center space-y-2">
        <div className="inline-flex items-center space-x-2 rounded-full glass-panel px-4 py-2 text-xs text-[var(--text-secondary)]">
          {isSlowNetwork ? (
            <>
              <Wifi className="h-3.5 w-3.5 text-[var(--status-action)] animate-pulse" />
              <span>
                Your network connection appears slow — still syncing securely in the background...
              </span>
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
              <span>{title}</span>
            </>
          )}
        </div>

        {isVerySlow && onRetry && (
          <button
            onClick={onRetry}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            Tap to retry connection
          </button>
        )}
      </div>
    </div>
  );
}
