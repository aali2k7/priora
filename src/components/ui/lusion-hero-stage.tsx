"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface LusionHeroStageProps {
  className?: string;
  variant?: "hero" | "split";
  showHint?: boolean;
  children?: React.ReactNode;
}

interface JackBody {
  group: THREE.Group;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  baseSpin: THREE.Vector3;
  phase: number;
  springK: number;
  damping: number;
  radius: number;
}

interface MicroBead {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
  amp: number;
}

const JACK_LAYOUTS: Array<{
  pos: [number, number, number];
  scale: number;
  rot: [number, number, number];
  finish: "obsidian" | "lime" | "ceramic";
}> = [
  // Foreground sculptural anchors
  { pos: [-3.3, 0.75, 0.9], scale: 1.08, rot: [0.45, 0.62, 0.2], finish: "obsidian" },
  { pos: [-0.95, 1.45, 0.55], scale: 0.94, rot: [0.95, 0.3, -0.55], finish: "lime" },
  { pos: [1.35, -0.55, 1.25], scale: 1.12, rot: [0.25, -0.8, 0.4], finish: "ceramic" },
  { pos: [3.65, 0.9, 0.45], scale: 0.96, rot: [-0.6, 0.4, 0.75], finish: "obsidian" },
  { pos: [-1.8, -1.35, 1.05], scale: 0.98, rot: [0.7, -0.35, 1.1], finish: "ceramic" },

  // Midground rhythm cluster
  { pos: [0.25, 0.1, -0.4], scale: 1.18, rot: [0.55, 0.95, -0.25], finish: "lime" },
  { pos: [2.55, 1.55, -0.65], scale: 0.86, rot: [1.2, 0.2, 0.45], finish: "ceramic" },
  { pos: [-4.45, -0.85, -0.55], scale: 0.88, rot: [-0.45, 1.1, 0.3], finish: "lime" },
  { pos: [0.3, -1.85, -0.75], scale: 0.82, rot: [0.3, 0.65, -0.9], finish: "obsidian" },
  { pos: [-2.15, 2.05, -1.1], scale: 0.76, rot: [-0.85, -0.45, 0.2], finish: "ceramic" },

  // Depth accents
  { pos: [4.75, -1.1, -0.95], scale: 0.82, rot: [0.6, -1.05, 0.35], finish: "lime" },
  { pos: [-0.45, -0.2, -2.15], scale: 0.92, rot: [1.0, 0.5, 0.8], finish: "obsidian" },
  { pos: [1.95, -1.9, -1.95], scale: 0.72, rot: [-0.55, 0.85, -0.4], finish: "ceramic" },
  { pos: [-3.9, 1.9, -2.0], scale: 0.74, rot: [0.25, -0.6, 1.2], finish: "obsidian" },
];

const MICRO_BEADS: Array<{
  pos: [number, number, number];
  radius: number;
  color: "lime" | "cobalt" | "ceramic";
  phase: number;
  speed: number;
  amp: number;
}> = [
  { pos: [-2.2, 0.15, 1.5], radius: 0.11, color: "cobalt", phase: 0.2, speed: 1.1, amp: 0.18 },
  { pos: [2.55, 0.2, 1.35], radius: 0.09, color: "lime", phase: 1.8, speed: 1.35, amp: 0.22 },
  { pos: [0.75, 1.85, -0.2], radius: 0.1, color: "cobalt", phase: 3.1, speed: 0.9, amp: 0.16 },
  { pos: [-0.5, -1.65, 0.45], radius: 0.085, color: "ceramic", phase: 4.4, speed: 1.25, amp: 0.14 },
];

function FallbackStage() {
  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#0B0D0C]"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(circle at 28% 36%, rgba(182, 245, 39, 0.16), transparent 46%), radial-gradient(circle at 72% 64%, rgba(22, 56, 255, 0.22), transparent 50%), radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.06), transparent 62%)",
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center gap-8 opacity-90">
        <svg viewBox="0 0 120 120" className="h-24 w-24 rotate-12 drop-shadow-2xl">
          <rect x="44" y="12" width="32" height="96" rx="14" fill="#1B1E22" />
          <rect x="12" y="44" width="96" height="32" rx="14" fill="#141618" />
          <circle cx="60" cy="60" r="10" fill="#08090B" />
        </svg>
        <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-12 drop-shadow-2xl">
          <rect x="44" y="12" width="32" height="96" rx="14" fill="#B6F527" />
          <rect x="12" y="44" width="96" height="32" rx="14" fill="#A4E21F" />
          <circle cx="60" cy="60" r="9" fill="#10140A" opacity="0.6" />
        </svg>
        <svg viewBox="0 0 120 120" className="h-28 w-28 rotate-[26deg] drop-shadow-2xl">
          <rect x="44" y="12" width="32" height="96" rx="14" fill="#F3F4F6" />
          <rect x="12" y="44" width="96" height="32" rx="14" fill="#E5E7EB" />
          <circle cx="60" cy="60" r="10" fill="#141618" opacity="0.35" />
        </svg>
      </div>
    </div>
  );
}

export function LusionHeroStage({
  className = "",
  variant = "hero",
  showHint = true,
  children,
}: LusionHeroStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer | null = null;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      const failId = requestAnimationFrame(() => setWebglFailed(true));
      return () => cancelAnimationFrame(failId);
    }

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.setAttribute("aria-hidden", "true");

    const initialWidth = Math.max(container.clientWidth, 1);
    const initialHeight = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(initialWidth, initialHeight, false);
    renderer.setClearColor(0x0b0d0c, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d0c);
    scene.fog = new THREE.FogExp2(0x0b0d0c, 0.055);

    const camera = new THREE.PerspectiveCamera(
      variant === "split" ? 42 : 36,
      initialWidth / initialHeight,
      0.1,
      40
    );
    const baseCamZ = variant === "split" ? 9.8 : 8.6;
    camera.position.set(0, 0, baseCamZ);

    // Procedural Studio PMREM Environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;

    // Studio Lighting Rig: Key + Cool Rim + Subtle Acid Lime Bounce
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.22);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfcfdff, 2.7);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const coolRimLight = new THREE.DirectionalLight(0x8db8ff, 2.1);
    coolRimLight.position.set(-8, 3.5, -6);
    scene.add(coolRimLight);

    const limeBounceLight = new THREE.DirectionalLight(0xb6f527, 1.45);
    limeBounceLight.position.set(-4.5, -6.5, 4.5);
    scene.add(limeBounceLight);

    const warmFillLight = new THREE.PointLight(0xfff5e4, 18, 22, 1.6);
    warmFillLight.position.set(4.5, -2.8, 5.2);
    scene.add(warmFillLight);

    const cobaltEdgeLight = new THREE.PointLight(0x1638ff, 14, 18, 1.6);
    cobaltEdgeLight.position.set(-5.2, 2.4, 2.2);
    scene.add(cobaltEdgeLight);

    // Shared Tactile Machined Cross/Jack Geometries
    const hubGeom = new RoundedBoxGeometry(0.84, 0.84, 0.84, 5, 0.25);
    const armGeom = new THREE.CylinderGeometry(0.295, 0.295, 1.72, 28, 1);
    const collarGeom = new THREE.TorusGeometry(0.285, 0.048, 14, 28);
    const capGeom = new THREE.CylinderGeometry(0.215, 0.295, 0.13, 24);
    const boreGeom = new THREE.CylinderGeometry(0.125, 0.125, 0.035, 20);
    const beadGeom = new THREE.SphereGeometry(1, 24, 20);

    // Shared Physically Based Materials
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x141618,
      roughness: 0.42,
      metalness: 0.22,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
    });

    const limeMat = new THREE.MeshPhysicalMaterial({
      color: 0xb6f527,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: 0x1f3100,
      emissiveIntensity: 0.16,
    });

    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: 0xf3f4f6,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });

    const recessMat = new THREE.MeshStandardMaterial({
      color: 0x07080a,
      roughness: 0.9,
      metalness: 0.1,
    });

    const cobaltBeadMat = new THREE.MeshPhysicalMaterial({
      color: 0x1638ff,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      emissive: 0x0b1c80,
      emissiveIntensity: 0.35,
    });

    const materialsMap = {
      obsidian: obsidianMat,
      lime: limeMat,
      ceramic: ceramicMat,
    };

    const beadMaterialsMap = {
      lime: limeMat,
      cobalt: cobaltBeadMat,
      ceramic: ceramicMat,
    };

    const clusterGroup = new THREE.Group();
    scene.add(clusterGroup);

    const upAxis = new THREE.Vector3(0, 1, 0);
    const zAxis = new THREE.Vector3(0, 0, 1);
    const outwardDir = new THREE.Vector3();

    const buildJackGroup = (material: THREE.Material): THREE.Group => {
      const g = new THREE.Group();

      const hub = new THREE.Mesh(hubGeom, material);
      g.add(hub);

      const axes = [
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 0, 1),
      ];

      for (const dir of axes) {
        const arm = new THREE.Mesh(armGeom, material);
        arm.quaternion.setFromUnitVectors(upAxis, dir);
        g.add(arm);

        for (const sign of [-1, 1] as const) {
          outwardDir.copy(dir).multiplyScalar(sign);

          const collar = new THREE.Mesh(collarGeom, material);
          collar.position.copy(outwardDir).multiplyScalar(0.82);
          collar.quaternion.setFromUnitVectors(zAxis, dir);
          g.add(collar);

          const cap = new THREE.Mesh(capGeom, material);
          cap.position.copy(outwardDir).multiplyScalar(0.9);
          cap.quaternion.setFromUnitVectors(upAxis, outwardDir);
          g.add(cap);

          const bore = new THREE.Mesh(boreGeom, recessMat);
          bore.position.copy(outwardDir).multiplyScalar(0.958);
          bore.quaternion.setFromUnitVectors(upAxis, outwardDir);
          g.add(bore);
        }
      }

      return g;
    };

    const spreadScale = variant === "split" ? 0.78 : 1.0;

    const jacks: JackBody[] = JACK_LAYOUTS.map((layout, idx) => {
      const group = buildJackGroup(materialsMap[layout.finish]);
      const basePos = new THREE.Vector3(
        layout.pos[0] * spreadScale,
        layout.pos[1] * (variant === "split" ? 0.94 : 1.0),
        layout.pos[2]
      );
      group.position.copy(basePos);
      group.rotation.set(layout.rot[0], layout.rot[1], layout.rot[2]);
      group.scale.setScalar(layout.scale * (variant === "split" ? 0.92 : 1.0));
      clusterGroup.add(group);

      const dir = idx % 2 === 0 ? 1 : -1;
      return {
        group,
        basePos,
        pos: basePos.clone(),
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        baseSpin: new THREE.Vector3(
          (0.11 + (idx % 4) * 0.03) * dir,
          (0.15 + (idx % 3) * 0.04) * (idx % 3 === 0 ? -1 : 1),
          (0.06 + (idx % 5) * 0.02) * dir
        ),
        phase: idx * 0.72,
        springK: 4.8 + (idx % 3) * 0.7,
        damping: 3.6 + (idx % 2) * 0.4,
        radius: 0.95 * layout.scale,
      };
    });

    const beads: MicroBead[] = MICRO_BEADS.map((b) => {
      const mesh = new THREE.Mesh(beadGeom, beadMaterialsMap[b.color]);
      const basePos = new THREE.Vector3(
        b.pos[0] * spreadScale,
        b.pos[1],
        b.pos[2]
      );
      mesh.position.copy(basePos);
      mesh.scale.setScalar(b.radius);
      clusterGroup.add(mesh);
      return {
        mesh,
        basePos,
        phase: b.phase,
        speed: b.speed,
        amp: b.amp,
      };
    });

    // Pointer & Interaction State
    const pointerNDC = new THREE.Vector2(99, 99);
    const pointerWorld = new THREE.Vector3(99, 99, 0);
    const smoothedParallax = new THREE.Vector2(0, 0);
    const targetParallax = new THREE.Vector2(0, 0);
    let pointerActive = false;

    const raycaster = new THREE.Raycaster();
    const interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const rayHit = new THREE.Vector3();
    const tmpForce = new THREE.Vector3();
    const tmpDiff = new THREE.Vector3();
    const tmpTarget = new THREE.Vector3();

    const updatePointerFromEvent = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerNDC.set(nx, ny);
      targetParallax.set(nx, ny);
      pointerActive = true;

      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(interactionPlane, rayHit)) {
        pointerWorld.copy(rayHit);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointerFromEvent(e.clientX, e.clientY);
    };

    const handlePointerLeave = () => {
      pointerActive = false;
      targetParallax.set(0, 0);
      pointerWorld.set(99, 99, 0);
    };

    const handlePointerDown = (e: PointerEvent) => {
      updatePointerFromEvent(e.clientX, e.clientY);
      if (prefersReduced) return;

      for (const jack of jacks) {
        tmpDiff.subVectors(jack.pos, pointerWorld);
        const dist = tmpDiff.length();
        const reach = 4.6;
        if (dist < reach) {
          const strength = Math.pow(1 - dist / reach, 1.35);
          if (dist > 0.001) tmpDiff.divideScalar(dist);
          else tmpDiff.set(0, 1, 0);

          jack.vel.addScaledVector(tmpDiff, 4.6 * strength + 0.8);
          jack.vel.z += (Math.random() - 0.5) * 1.4 * strength;
          jack.rotVel.x += (Math.random() - 0.5) * 6.5 * strength + 1.2 * strength;
          jack.rotVel.y += (Math.random() - 0.5) * 6.5 * strength - 1.1 * strength;
          jack.rotVel.z += (Math.random() - 0.5) * 4.2 * strength;
        }
      }
    };

    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    container.addEventListener("pointerdown", handlePointerDown, { passive: true });

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !renderer) return;
      const w = Math.max(Math.round(entry.contentRect.width), 1);
      const h = Math.max(Math.round(entry.contentRect.height), 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) lastTime = performance.now();
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    let rafId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    const stepAndRender = (now: number) => {
      if (disposed || !renderer) return;
      rafId = requestAnimationFrame(stepAndRender);

      if (!isVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.048);
      lastTime = now;

      if (!prefersReduced) {
        elapsed += dt;
      }

      // Smooth camera parallax
      smoothedParallax.lerp(targetParallax, prefersReduced ? 0.04 : 0.06);
      camera.position.x = smoothedParallax.x * 0.65;
      camera.position.y = smoothedParallax.y * 0.42;
      camera.position.z = baseCamZ;
      camera.lookAt(0, 0, -0.35);

      // Update floating sculptural jacks with spring-damper & cursor repulsion
      for (const jack of jacks) {
        const breathX = prefersReduced ? 0 : Math.cos(elapsed * 0.48 + jack.phase) * 0.16;
        const breathY = prefersReduced ? 0 : Math.sin(elapsed * 0.62 + jack.phase * 1.1) * 0.22;
        const breathZ = prefersReduced ? 0 : Math.sin(elapsed * 0.36 + jack.phase * 0.8) * 0.12;

        tmpTarget.set(
          jack.basePos.x + breathX,
          jack.basePos.y + breathY,
          jack.basePos.z + breathZ
        );

        // Hooke spring back to floating rest coordinate
        tmpForce.subVectors(tmpTarget, jack.pos).multiplyScalar(jack.springK);

        // Gentle cursor repulsion field
        if (pointerActive && !prefersReduced) {
          tmpDiff.subVectors(jack.pos, pointerWorld);
          const distSq = tmpDiff.lengthSq();
          const fieldR = 2.65;
          if (distSq < fieldR * fieldR && distSq > 0.0004) {
            const dist = Math.sqrt(distSq);
            const push = Math.pow(1 - dist / fieldR, 2) * 14.5;
            tmpForce.addScaledVector(tmpDiff.divideScalar(dist), push);
            jack.rotVel.y += push * 0.014 * dt * (jack.pos.x >= pointerWorld.x ? 1 : -1);
            jack.rotVel.x += push * 0.01 * dt * (jack.pos.y >= pointerWorld.y ? -1 : 1);
          }
        }

        // Semi-implicit Euler integration
        jack.vel.addScaledVector(tmpForce, dt);
        jack.vel.multiplyScalar(Math.exp(-jack.damping * dt));
        jack.pos.addScaledVector(jack.vel, dt);
        jack.group.position.copy(jack.pos);

        if (!prefersReduced) {
          jack.rotVel.multiplyScalar(Math.exp(-2.4 * dt));
          jack.group.rotation.x += (jack.baseSpin.x + jack.rotVel.x) * dt;
          jack.group.rotation.y += (jack.baseSpin.y + jack.rotVel.y) * dt;
          jack.group.rotation.z += (jack.baseSpin.z + jack.rotVel.z) * dt;
        }
      }

      for (const bead of beads) {
        if (!prefersReduced) {
          bead.mesh.position.x =
            bead.basePos.x + Math.sin(elapsed * bead.speed + bead.phase) * bead.amp * 0.6;
          bead.mesh.position.y =
            bead.basePos.y + Math.cos(elapsed * bead.speed * 0.9 + bead.phase) * bead.amp;
        }
      }

      renderer.render(scene, camera);
    };

    // Initial synchronous draw so frame 0 is immediately populated
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(stepAndRender);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      container.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("webglcontextlost", handleContextLost);

      hubGeom.dispose();
      armGeom.dispose();
      collarGeom.dispose();
      capGeom.dispose();
      boreGeom.dispose();
      beadGeom.dispose();

      obsidianMat.dispose();
      limeMat.dispose();
      ceramicMat.dispose();
      recessMat.dispose();
      cobaltBeadMat.dispose();

      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();

      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [variant]);

  const rounding = variant === "hero" ? "rounded-[28px]" : "";

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#0B0D0C] select-none touch-none ${rounding} ${className}`}
    >
      {webglFailed && <FallbackStage />}

      {/* Subtle architectural vignette & optical sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, transparent 38%, rgba(5, 5, 7, 0.56) 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
      />

      {children}

      {showHint && !webglFailed && (
        <div className="pointer-events-none absolute bottom-5 right-6 flex items-center gap-2 rounded-full border border-white/12 bg-black/35 px-3.5 py-1.5 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B6F527] animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/75">
            Move / Click to impulse
          </span>
        </div>
      )}
    </div>
  );
}
