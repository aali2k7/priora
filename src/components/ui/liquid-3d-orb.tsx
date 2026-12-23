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
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fibonacci lattice coordinates on the sculptural sphere
    const points: Array<{ x: number; y: number; z: number; tone: number }> = [];
    const totalPoints = 128;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < totalPoints; i++) {
      const y = 1 - (i / (totalPoints - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        tone: i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0, // 2=acid lime, 1=electric cobalt, 0=ceramic
      });
    }

    let targetRotX = 0.34;
    let targetRotY = 0;
    let rotX = 0.34;
    let rotY = 0;
    let frameId = 0;
    let isVisible = true;
    let t = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetRotY = (e.clientX / window.innerWidth - 0.5) * 1.4;
      targetRotX = 0.34 - (e.clientY / window.innerHeight - 0.5) * 1.1;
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
    const radius = size * 0.275;

    const drawRing = (
      tiltA: number,
      tiltB: number,
      phase: number,
      color: string,
      width: number,
      behind: boolean
    ) => {
      const ringR = radius * 1.46;
      const steps = 80;
      ctx.save();
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.lineCap = "round";
      ctx.beginPath();
      let started = false;

      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x0 = Math.cos(a) * ringR;
        const y0 = Math.sin(a) * ringR * 0.34;
        const z0 = Math.sin(a) * ringR * 0.94;

        const x1 = x0 * Math.cos(tiltA + phase) - y0 * Math.sin(tiltA + phase);
        const y1 = x0 * Math.sin(tiltA + phase) + y0 * Math.cos(tiltA + phase);
        const z1 = z0 * Math.cos(tiltB) - y1 * Math.sin(tiltB);
        const y2 = z0 * Math.sin(tiltB) + y1 * Math.cos(tiltB);

        const isBack = z1 < 0;
        if (isBack !== behind) {
          started = false;
          continue;
        }

        const p = 3.2 / (3.2 - z1 / radius);
        const px = cx + x1 * p * 0.86;
        const py = cy + y2 * p * 0.86;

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

    const drawFrame = () => {
      ctx.clearRect(0, 0, size, size);

      // Subtle architectural grounding glow
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius * 1.85);
      halo.addColorStop(0, "rgba(22, 56, 255, 0.14)");
      halo.addColorStop(0.55, "rgba(46, 232, 232, 0.06)");
      halo.addColorStop(1, "rgba(241, 242, 248, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // 1. Back halves of tilted precision gyroscope rings
      drawRing(0.52, rotX * 0.65, t * 0.42, "rgba(22, 56, 255, 0.22)", Math.max(1.1, size * 0.006), true);
      drawRing(-0.74, -rotX * 0.52, -t * 0.3, "rgba(182, 245, 39, 0.38)", Math.max(1.3, size * 0.007), true);

      // 2. Sculpted Obsidian-to-Ceramic Machined Sphere Body
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.36,
        cy - radius * 0.38,
        radius * 0.06,
        cx,
        cy,
        radius * 1.08
      );
      sphereGrad.addColorStop(0, "#3A3F4B");
      sphereGrad.addColorStop(0.28, "#1A1D24");
      sphereGrad.addColorStop(0.66, "#0D0F13");
      sphereGrad.addColorStop(1, "#07080A");

      ctx.save();
      ctx.shadowColor = "rgba(10, 11, 14, 0.28)";
      ctx.shadowBlur = size * 0.11;
      ctx.shadowOffsetY = size * 0.04;
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Studio rim reflections inside clipped sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Electric cobalt left-upper softbox reflection
      const cobaltBounce = ctx.createRadialGradient(
        cx - radius * 0.72,
        cy - radius * 0.25,
        radius * 0.04,
        cx - radius * 0.55,
        cy - radius * 0.1,
        radius * 0.9
      );
      cobaltBounce.addColorStop(0, "rgba(22, 56, 255, 0.72)");
      cobaltBounce.addColorStop(0.55, "rgba(46, 232, 232, 0.22)");
      cobaltBounce.addColorStop(1, "rgba(22, 56, 255, 0)");
      ctx.fillStyle = cobaltBounce;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Acid lime lower-right bounce
      const limeBounce = ctx.createRadialGradient(
        cx + radius * 0.65,
        cy + radius * 0.6,
        radius * 0.04,
        cx + radius * 0.55,
        cy + radius * 0.45,
        radius * 0.85
      );
      limeBounce.addColorStop(0, "rgba(182, 245, 39, 0.58)");
      limeBounce.addColorStop(0.55, "rgba(182, 245, 39, 0.14)");
      limeBounce.addColorStop(1, "rgba(182, 245, 39, 0)");
      ctx.fillStyle = limeBounce;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Crisp ceramic studio specular highlight
      const spec = ctx.createRadialGradient(
        cx - radius * 0.34,
        cy - radius * 0.38,
        0,
        cx - radius * 0.34,
        cy - radius * 0.38,
        radius * 0.42
      );
      spec.addColorStop(0, "rgba(255, 255, 255, 0.82)");
      spec.addColorStop(0.35, "rgba(241, 242, 248, 0.22)");
      spec.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = spec;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // 3. Rotating Lattice Nodes inside sphere envelope
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected: Array<{ px: number; py: number; z: number; alpha: number; r: number; tone: number }> = [];
      for (const pt of points) {
        const wave = 1 + Math.sin(t * 2.0 + pt.y * 3.2) * 0.035;
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;

        if (z2 < -0.2) continue;
        const perspective = 2.8 / (2.8 - z2);
        projected.push({
          px: cx + x1 * radius * 0.84 * wave * perspective,
          py: cy + y2 * radius * 0.84 * wave * perspective,
          z: z2,
          alpha: Math.max(0.12, Math.min(0.95, (z2 + 0.3) * 0.72)),
          r: Math.max(0.9, perspective * (size * (pt.tone === 2 ? 0.0085 : 0.0062))),
          tone: pt.tone,
        });
      }
      projected.sort((a, b) => a.z - b.z);
      for (const p of projected) {
        if (p.tone === 2) ctx.fillStyle = `rgba(182, 245, 39, ${p.alpha})`;
        else if (p.tone === 1) ctx.fillStyle = `rgba(46, 232, 232, ${p.alpha * 0.88})`;
        else ctx.fillStyle = `rgba(243, 244, 246, ${p.alpha * 0.65})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Razor ceramic outer rim stroke
      ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Front halves of precision gyroscope rings
      drawRing(0.52, rotX * 0.65, t * 0.42, "rgba(22, 56, 255, 0.72)", Math.max(1.2, size * 0.007), false);
      drawRing(-0.74, -rotX * 0.52, -t * 0.3, "rgba(182, 245, 39, 0.86)", Math.max(1.3, size * 0.0075), false);

      // Orbiting satellites (Acid Lime + Ceramic)
      const satA = t * 1.15;
      const sx1 = cx + Math.cos(satA) * radius * 1.44;
      const sy1 = cy + Math.sin(satA) * radius * 0.44;
      ctx.fillStyle = "#B6F527";
      ctx.beginPath();
      ctx.arc(sx1, sy1, Math.max(2.6, size * 0.017), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0A0B0E";
      ctx.lineWidth = 1;
      ctx.stroke();

      const satB = -t * 0.85 + Math.PI * 0.7;
      const sx2 = cx + Math.cos(satB) * radius * 1.38;
      const sy2 = cy - Math.sin(satB) * radius * 0.52;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(sx2, sy2, Math.max(2.2, size * 0.013), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(22, 56, 255, 0.65)";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const render = () => {
      frameId = requestAnimationFrame(render);
      if (!isVisible) return;
      if (!prefersReduced) t += 0.012;
      rotY += (targetRotY + t - rotY) * 0.06;
      rotX += (targetRotX - rotX) * 0.06;
      drawFrame();
    };

    drawFrame();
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
