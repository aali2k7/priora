"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface LusionCinemaOrbProps {
  className?: string;
}

const HALO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  varying vec2 vUv;

  vec3 spectralColor(float t) {
    // Crisp Lusion optical rainbow dispersion palette: cobalt -> cyan -> lime -> amber -> magenta -> violet
    vec3 c0 = vec3(0.086, 0.22, 1.0);
    vec3 c1 = vec3(0.18, 0.91, 0.91);
    vec3 c2 = vec3(0.714, 0.96, 0.153);
    vec3 c3 = vec3(1.0, 0.72, 0.24);
    vec3 c4 = vec3(0.95, 0.28, 0.65);
    vec3 c5 = vec3(0.45, 0.28, 1.0);

    float p = fract(t) * 6.0;
    if (p < 1.0) return mix(c0, c1, p);
    if (p < 2.0) return mix(c1, c2, p - 1.0);
    if (p < 3.0) return mix(c2, c3, p - 2.0);
    if (p < 4.0) return mix(c3, c4, p - 3.0);
    if (p < 5.0) return mix(c4, c5, p - 4.0);
    return mix(c5, c0, p - 5.0);
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    float angle = atan(centered.y, centered.x) / 6.2831853 + 0.5;

    float phase = angle + uTime * 0.055 + uPointer.x * 0.08;

    // Chromatic RGB radial dispersion rings around dark cinema void
    float baseR = 0.61 + 0.014 * sin(angle * 18.849 + uTime * 0.9);
    float offset = 0.018 + 0.008 * sin(uTime * 0.7 + angle * 6.283);

    float bandR = exp(-pow((r - (baseR + offset)) / 0.055, 2.0));
    float bandG = exp(-pow((r - baseR) / 0.048, 2.0));
    float bandB = exp(-pow((r - (baseR - offset)) / 0.058, 2.0));

    float outerGlow = exp(-pow((r - baseR) / 0.16, 2.0)) * 0.34;

    vec3 spec = spectralColor(phase);
    vec3 specShift = spectralColor(phase + 0.16);

    vec3 col = vec3(
      bandR * (spec.r * 0.9 + 0.18),
      bandG * (spec.g * 0.85 + specShift.g * 0.25),
      bandB * (spec.b * 0.9 + specShift.b * 0.2)
    );
    col += mix(spec, specShift, 0.5) * outerGlow;

    // Modulate intensity slightly around the rim for organic cinema lens flare feel
    float sweep = 0.68 + 0.32 * sin((angle - uTime * 0.09) * 12.566 + uPointer.y * 1.4);
    float edgeFade = smoothstep(1.0, 0.72, r);
    float alpha = clamp((bandR + bandG + bandB) * 0.36 + outerGlow * 0.65, 0.0, 0.92) * sweep * edgeFade;

    gl_FragColor = vec4(col * 1.25, alpha);
  }
`;

const FRESNEL_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRESNEL_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 3.6);
    float shift = 0.5 + 0.5 * sin(uTime * 0.65 + vNormal.x * 3.0 - vNormal.y * 2.2);
    vec3 cA = vec3(0.086, 0.22, 1.0);
    vec3 cB = vec3(0.18, 0.91, 0.91);
    vec3 cC = vec3(0.714, 0.96, 0.153);
    vec3 tint = mix(mix(cA, cB, shift), cC, smoothstep(0.55, 1.0, vNormal.y * 0.5 + 0.5));
    gl_FragColor = vec4(tint * fresnel * 1.3, fresnel * 0.48);
  }
`;

function CinemaFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#050507]" aria-hidden="true">
      <div
        className="h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full opacity-75 blur-[2px]"
        style={{
          background:
            "conic-gradient(from 40deg, #1638FF, #2EE8E8, #B6F527, #FFB83D, #F247A6, #7347FF, #1638FF)",
          WebkitMaskImage:
            "radial-gradient(circle, transparent 52%, black 57%, black 62%, transparent 72%)",
          maskImage:
            "radial-gradient(circle, transparent 52%, black 57%, black 62%, transparent 72%)",
        }}
      />
    </div>
  );
}

export function LusionCinemaOrb({ className = "" }: LusionCinemaOrbProps) {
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
        alpha: true,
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

    const w0 = Math.max(container.clientWidth, 1);
    const h0 = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w0, h0, false);
    renderer.setClearColor(0x050507, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);

    const camera = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 40);
    camera.position.set(0, 0, 6.4);

    // Environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.9;

    // Cinematic chromatic rim lighting
    const cobaltRim = new THREE.DirectionalLight(0x1638ff, 3.4);
    cobaltRim.position.set(-5.5, 2.2, 3.5);
    scene.add(cobaltRim);

    const cyanRim = new THREE.DirectionalLight(0x2ee8e8, 2.8);
    cyanRim.position.set(5.5, -1.8, 3.2);
    scene.add(cyanRim);

    const limeTop = new THREE.DirectionalLight(0xb6f527, 2.0);
    limeTop.position.set(1.5, 6.0, -2.5);
    scene.add(limeTop);

    const magentaBack = new THREE.PointLight(0xe645a3, 22, 18, 1.5);
    magentaBack.position.set(-3.2, -3.5, -1.2);
    scene.add(magentaBack);

    const centerGroup = new THREE.Group();
    scene.add(centerGroup);

    // Iridescent Liquid-Metal Torus Knot Core
    const knotGeom = new THREE.TorusKnotGeometry(1.16, 0.31, 180, 32, 2, 3);
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1219,
      metalness: 0.92,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 1.0,
      iridescenceIOR: 1.68,
      iridescenceThicknessRange: [180, 560],
    });
    const knotMesh = new THREE.Mesh(knotGeom, knotMat);
    centerGroup.add(knotMesh);

    // Outer Chromatic Fresnel Refraction Shell
    const shellGeom = new THREE.SphereGeometry(2.05, 48, 36);
    const shellUniforms = { uTime: { value: 0 } };
    const shellMat = new THREE.ShaderMaterial({
      uniforms: shellUniforms,
      vertexShader: FRESNEL_VERT,
      fragmentShader: FRESNEL_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shellMesh = new THREE.Mesh(shellGeom, shellMat);
    centerGroup.add(shellMesh);

    // Chromatic Rainbow Dispersion Lens Halo Plane
    const haloGeom = new THREE.PlaneGeometry(7.2, 7.2);
    const haloUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };
    const haloMat = new THREE.ShaderMaterial({
      uniforms: haloUniforms,
      vertexShader: HALO_VERT,
      fragmentShader: HALO_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.position.z = -0.75;
    scene.add(haloMesh);

    // Subtle secondary slanted ring line
    const wireRingGeom = new THREE.TorusGeometry(2.38, 0.008, 12, 120);
    const wireRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
    });
    const wireRing = new THREE.Mesh(wireRingGeom, wireRingMat);
    wireRing.rotation.set(1.18, 0.35, -0.2);
    scene.add(wireRing);

    const targetPointer = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetPointer.set(nx, ny);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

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

    const animate = (now: number) => {
      if (disposed || !renderer) return;
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      if (!prefersReduced) elapsed += dt;

      smoothPointer.lerp(targetPointer, 0.05);

      haloUniforms.uTime.value = elapsed;
      haloUniforms.uPointer.value.copy(smoothPointer);
      shellUniforms.uTime.value = elapsed;

      centerGroup.rotation.y = elapsed * 0.28 + smoothPointer.x * 0.55;
      centerGroup.rotation.x = Math.sin(elapsed * 0.22) * 0.22 - smoothPointer.y * 0.42;

      wireRing.rotation.z = -0.2 + elapsed * 0.12 + smoothPointer.x * 0.2;
      wireRing.rotation.x = 1.18 + smoothPointer.y * 0.15;

      haloMesh.position.x = smoothPointer.x * 0.18;
      haloMesh.position.y = smoothPointer.y * 0.14;

      renderer.render(scene, camera);
    };

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("webglcontextlost", handleContextLost);

      knotGeom.dispose();
      knotMat.dispose();
      shellGeom.dispose();
      shellMat.dispose();
      haloGeom.dispose();
      haloMat.dispose();
      wireRingGeom.dispose();
      wireRingMat.dispose();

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
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#050507] ${className}`}
      aria-hidden="true"
    >
      {webglFailed && <CinemaFallback />}
    </div>
  );
}
