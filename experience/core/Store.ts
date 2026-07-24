"use client";

import { create } from "zustand";
import type { Viewport } from "@/experience/types";

type ExperienceState = {
  viewport: Viewport;
  isReady: boolean;
  isSuspended: boolean;
  activeCameraId: string | null;
  setViewport: (viewport: Viewport) => void;
  setReady: (ready: boolean) => void;
  setSuspended: (suspended: boolean) => void;
  setActiveCamera: (id: string | null) => void;
};

export const useExperienceStore = create<ExperienceState>((set) => ({
  viewport: {
    width: 0,
    height: 0,
    pixelRatio: 1,
    aspect: 1,
  },
  isReady: false,
  isSuspended: false,
  activeCameraId: null,

  setViewport: (viewport) => set({ viewport }),
  setReady: (isReady) => set({ isReady }),
  setSuspended: (isSuspended) => set({ isSuspended }),
  setActiveCamera: (activeCameraId) => set({ activeCameraId }),
}));

// App-level UI store (non-3D concerns)
type AppState = {
  lenisEnabled: boolean;
  scrollProgress: number;
  setLenisEnabled: (enabled: boolean) => void;
  setScrollProgress: (progress: number) => void;
};

export const useAppStore = create<AppState>((set) => ({
  lenisEnabled: true,
  scrollProgress: 0,
  setLenisEnabled: (lenisEnabled) => set({ lenisEnabled }),
  setScrollProgress: (scrollProgress) => set({ scrollProgress }),
}));
