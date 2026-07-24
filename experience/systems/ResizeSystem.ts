"use client";

import { appEvents } from "@/experience/events";
import type { Viewport } from "@/experience/types";
import { useExperienceStore } from "@/experience/core/Store";

/**
 * Resize System - centralized viewport tracking
 * Foundation only, no scene manipulation.
 */

export class ResizeSystem {
  private observer: ResizeObserver | null = null;
  private current: Viewport = {
    width: 0,
    height: 0,
    pixelRatio: 1,
    aspect: 1,
  };

  private target: HTMLElement | Window | null = null;

  init(target: HTMLElement | Window = window): void {
    this.target = target;

    if (target instanceof Window) {
      window.addEventListener("resize", this.handleResize, { passive: true });
      this.handleResize();
    } else if (target instanceof HTMLElement) {
      this.observer = new ResizeObserver(this.handleResize);
      this.observer.observe(target);
      this.handleResize();
    }
  }

  private handleResize = (): void => {
    let width: number;
    let height: number;

    if (this.target instanceof Window) {
      width = window.innerWidth;
      height = window.innerHeight;
    } else if (this.target instanceof HTMLElement) {
      const rect = this.target.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
    } else {
      width = window.innerWidth;
      height = window.innerHeight;
    }

    const pixelRatio = typeof window !== "undefined" ? window.devicePixelRatio : 1;

    const next: Viewport = {
      width,
      height,
      pixelRatio,
      aspect: width / Math.max(height, 1),
    };

    // Avoid noisy emits
    if (
      this.current.width === next.width &&
      this.current.height === next.height &&
      this.current.pixelRatio === next.pixelRatio
    ) {
      return;
    }

    this.current = next;
    useExperienceStore.getState().setViewport(next);
    appEvents.emit("viewport:change", next);
  };

  getViewport(): Viewport {
    return this.current;
  }

  dispose(): void {
    if (this.target instanceof Window) {
      window.removeEventListener("resize", this.handleResize);
    }
    this.observer?.disconnect();
    this.observer = null;
    this.target = null;
  }
}

export const resizeSystem = new ResizeSystem();
