import type { ExperienceConfig } from "@/experience/types";

export const defaultExperienceConfig: ExperienceConfig = {
  dpr: [1, 2],
  render: {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    stencil: false,
    depth: true,
  },
  camera: {
    fov: 45,
    near: 0.1,
    far: 100,
    position: [0, 0, 5],
  },
} as const;

export const GSAP_CONFIG = {
  defaults: {
    ease: "power2.out",
    duration: 1,
  },
} as const;

export const LENIS_CONFIG = {
  duration: 1.2,
  easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: "vertical" as const,
  gestureOrientation: "vertical" as const,
  smoothWheel: true,
  smoothTouch: false,
  touchMultiplier: 2,
};
