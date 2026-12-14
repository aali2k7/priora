"use client";

import React, { useEffect, useRef } from "react";

interface Liquid3DOrbProps {
  className?: string;
  size?: number;
}

export function Liquid3DOrb({ className = "", size = 280 }: Liquid3DOrbProps) {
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

    // 3D sphere lattice + tilted orbital rings
    const points: Array<{ x: number; y: number; z: number; hue: number }> = [];
    const totalPoints = 150;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < totalPoints; i++) {
      const y = 1 - (i / (totalPoints - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        hue: 205 + (i / totalPoints) * 115,
      });
    }

    let targetRotX = 0.35;
    let targetRotY = 0;
    let rotX = 0.35;
    let rotY = 0;
    let frameId = 0;
    let isVisible = true;
    let t = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetRotY = (e.clientX / window.innerWidth - 0.5) * 1.4;
      targetRotX = 0.35 - (e.clientY / window.innerHeight - 0.5) * 1.2;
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
    const radius = size * 0.27;

    const drawRing = (tiltA: number, tiltB: number, phase: number, color: string, behind: boolean) => {
      const ringR = radius * 1.48;
      const steps = 72;
      ctx.save();
      ctx.lineWidth = Math.max(1.2, size * 0.006);
      ctx.strokeStyle = color;
      ctx.beginPath();
      let started = false;

      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x0 = Math.cos(a) * ringR;
        const y0 = Math.sin(a) * ringR * 0.36;
        const z0 = Math.sin(a) * ringR * 0.92;

        // Rotate by tiltA/tiltB + live spin
        const x1 = x0 * Math.cos(tiltA + phase) - y0 * Math.sin(tiltA + phase);
        const y1 = x0 * Math.sin(tiltA + phase) + y0 * Math.cos(tiltA + phase);
        const z1 = z0 * Math.cos(tiltB) - y1 * Math.sin(tiltB);
        const y2 = z0 * Math.sin(tiltB) + y1 * Math.cos(tiltB);

        const isBack = z1 < 0;
        if (isBack !== behind) {
          started = false;
          continue;
        }

        const p = 3 / (3 - z1 / radius);
        const px = cx + x1 * p * 0.85;
        const py = cy + y2 * p * 0.85;

        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    const render = () => {
      frameId = requestAnimationFrame(render);
      if (!isVisible) return;
      if (!prefersReduced) t += 0.012;

      rotY += (targetRotY + t - rotY) * 0.06;
      rotX += (targetRotX - rotX) * 0.06;

      ctx.clearRect(0, 0, size, size);

      // 1. Back halves of 3D gyroscope rings
      drawRing(0.55, rotX * 0.7, t * 0.45, "rgba(0, 113, 227, 0.24)", true);
      drawRing(-0.7, -rotX * 0.5, -t * 0.35, "rgba(219, 39, 119, 0.20)", true);

      // 2. Shaded 3D Liquid Glass Sphere Body
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.35,
        cy - radius * 0.38,
        radius * 0.08,
        cx,
        cy,
        radius * 1.15
      );
      sphereGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      sphereGrad.addColorStop(0.32, "rgba(191, 219, 254, 0.65)");
      sphereGrad.addColorStop(0.68, "rgba(221, 214, 254, 0.45)");
      sphereGrad.addColorStop(1, "rgba(251, 207, 232, 0.22)");

      ctx.save();
      ctx.shadowColor = "rgba(99, 102, 241, 0.18)";
      ctx.shadowBlur = size * 0.12;
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle glossy rim
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 3. 3D Rotating Lattice Nodes
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected: Array<{ px: number; py: number; z: number; alpha: number; r: number; hue: number }> = [];
      for (const pt of points) {
        const wave = 1 + Math.sin(t * 2.2 + pt.y * 3.5) * 0.04;
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;

        const perspective = 2.8 / (2.8 - z2);
        projected.push({
          px: cx + x1 * radius * 0.94 * wave * perspective,
          py: cy + y2 * radius * 0.94 * wave * perspective,
          z: z2,
          alpha: Math.max(0.15, Math.min(0.9, (z2 + 1.1) * 0.45)),
          r: Math.max(1.1, perspective * (size * 0.007)),
          hue: pt.hue,
        });
      }
      projected.sort((a, b) => a.z - b.z);
      for (const p of projected) {
        ctx.fillStyle = `hsla(${p.hue}, 82%, 62%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Front halves of 3D gyroscope rings + orbiting glossy bead
      drawRing(0.55, rotX * 0.7, t * 0.45, "rgba(0, 113, 227, 0.46)", false);
      drawRing(-0.7, -rotX * 0.5, -t * 0.35, "rgba(219, 39, 119, 0.38)", false);

      // Orbiting 3D glass satellite
      const satA = t * 1.4;
      const sx = cx + Math.cos(satA) * radius * 1.45;
      const sy = cy + Math.sin(satA) * radius * 0.48;
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(3, size * 0.018), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0, 113, 227, 0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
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
