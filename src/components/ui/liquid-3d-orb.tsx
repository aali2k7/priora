"use client";

import React, { useEffect, useRef } from "react";

interface Liquid3DOrbProps {
  className?: string;
  size?: number;
}

export function Liquid3DOrb({ className = "", size = 320 }: Liquid3DOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    // Fibonacci sphere points for a clean Apple-like 3D lattice orb
    const totalPoints = 190;
    const points: Array<{ x: number; y: number; z: number; hueOffset: number }> = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < totalPoints; i++) {
      const y = 1 - (i / (totalPoints - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY,
        hueOffset: (i / totalPoints) * 60,
      });
    }

    let targetRotX = 0.28;
    let targetRotY = 0;
    let rotX = 0.28;
    let rotY = 0;
    let frameId = 0;
    let isVisible = true;

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 1.1;
      const ny = (e.clientY / window.innerHeight - 0.5) * 1.1;
      targetRotY = nx;
      targetRotX = 0.28 - ny;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    const cx = size / 2;
    const cy = size / 2;
    const baseRadius = size * 0.34;
    let t = 0;

    const render = () => {
      frameId = requestAnimationFrame(render);
      if (!isVisible) return;

      if (!prefersReduced) {
        t += 0.008;
      }

      rotY += (targetRotY + t - rotY) * 0.06;
      rotX += (targetRotX - rotX) * 0.06;

      ctx.clearRect(0, 0, size, size);

      // Soft iridescent glass core glow
      const glow = ctx.createRadialGradient(cx - 18, cy - 18, 12, cx, cy, baseRadius * 1.25);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      glow.addColorStop(0.45, "rgba(199, 222, 255, 0.36)");
      glow.addColorStop(0.78, "rgba(244, 212, 240, 0.24)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.25, 0, Math.PI * 2);
      ctx.fill();

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Subtle equatorial orbital ring
      ctx.save();
      ctx.strokeStyle = "rgba(0, 113, 227, 0.14)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.08) {
        const rx = Math.cos(a) * baseRadius * 1.24;
        const rz = Math.sin(a) * baseRadius * 1.24;
        const ry = rz * sinX * 0.45;
        const px = cx + rx * Math.cos(t * 0.4) - ry * 0.2;
        const py = cy + ry + Math.sin(a) * 14 * cosX;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      const projected: Array<{ px: number; py: number; z: number; alpha: number; r: number; hue: number }> = [];

      for (const pt of points) {
        // Wave modulation
        const wave = 1 + Math.sin(t * 2 + pt.y * 3.5) * 0.035;
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;

        const perspective = 2.6 / (2.6 - z2);
        const px = cx + x1 * baseRadius * wave * perspective;
        const py = cy + y2 * baseRadius * wave * perspective;
        const alpha = Math.max(0.12, Math.min(0.95, (z2 + 1.2) * 0.45));
        const r = Math.max(1.1, perspective * 2.1);

        projected.push({ px, py, z: z2, alpha, r, hue: 212 + pt.hueOffset });
      }

      projected.sort((a, b) => a.z - b.z);

      for (const p of projected) {
        ctx.fillStyle = `hsla(${p.hue}, 82%, 62%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    frameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", handlePointerMove);
      observer.disconnect();
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
}
