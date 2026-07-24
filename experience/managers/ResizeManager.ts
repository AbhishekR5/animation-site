"use client";

import type { Viewport } from "@/experience/types";

export type ResizeCallback = (viewport: Viewport) => void;
export type ResizeCleanup = () => void;

/**
 * ResizeManager - Single Responsibility: viewport observation
 * No scene, no camera, no renderer, no assets, no animation, no visuals
 * Only tracks size and notifies subscribers
 */

export class ResizeManager {
  readonly id = "resize";
  readonly enabled = true;

  private _viewport: Viewport = {
    width: 0,
    height: 0,
    pixelRatio: 1,
    aspect: 1,
  };

  private _target: HTMLElement | Window | null = null;
  private _observer: ResizeObserver | null = null;
  private _callbacks = new Map<symbol, ResizeCallback>();
  private _isObserving = false;

  init(target: HTMLElement | Window = typeof window !== "undefined" ? window : (null as unknown as Window)): void {
    if (this._isObserving) return;
    if (!target) return;

    this._target = target;
    this._isObserving = true;

    if (target instanceof Window) {
      target.addEventListener("resize", this.handleResize, { passive: true });
      this.handleResize();
    } else if (target instanceof HTMLElement) {
      this._observer = new ResizeObserver(this.handleResize);
      this._observer.observe(target);
      this.handleResize();
    }
  }

  private readonly handleResize = (): void => {
    let width: number;
    let height: number;

    if (this._target instanceof Window) {
      width = this._target.innerWidth;
      height = this._target.innerHeight;
    } else if (this._target instanceof HTMLElement) {
      const rect = this._target.getBoundingClientRect();
      // Fallback to innerWidth/Height if element reports 0 (common at init)
      width = rect.width || (typeof window !== "undefined" ? window.innerWidth : 0);
      height = rect.height || (typeof window !== "undefined" ? window.innerHeight : 0);
    } else {
      if (typeof window === "undefined") return;
      width = window.innerWidth;
      height = window.innerHeight;
    }

    const pixelRatio = typeof window !== "undefined" ? window.devicePixelRatio : 1;

    // Prevent duplicate emits
    if (
      this._viewport.width === width &&
      this._viewport.height === height &&
      this._viewport.pixelRatio === pixelRatio
    ) {
      return;
    }

    const next: Viewport = {
      width,
      height,
      pixelRatio,
      aspect: width / Math.max(height, 1),
    };

    this._viewport = next;

    Array.from(this._callbacks.values()).forEach((cb) => {
      try {
        cb(next);
      } catch (err) {
        console.error("[ResizeManager] callback error:", err);
      }
    });
  };

  subscribe(callback: ResizeCallback): ResizeCleanup {
    const id = Symbol("resize-callback");
    this._callbacks.set(id, callback);
    // Immediate emit with current if valid
    if (this._viewport.width > 0 && this._viewport.height > 0) {
      callback(this._viewport);
    }
    return () => {
      this._callbacks.delete(id);
    };
  }

  getViewport(): Viewport {
    return { ...this._viewport };
  }

  resize(width: number, height: number, pixelRatio: number): void {
    // Allow external forced resize (from managers registry pattern)
    const next: Viewport = {
      width,
      height,
      pixelRatio,
      aspect: width / Math.max(height, 1),
    };
    this._viewport = next;
    Array.from(this._callbacks.values()).forEach((cb) => cb(next));
  }

  dispose(): void {
    if (this._target instanceof Window) {
      this._target.removeEventListener("resize", this.handleResize);
    }
    this._observer?.disconnect();
    this._observer = null;
    this._target = null;
    this._callbacks.clear();
    this._isObserving = false;
  }

  get isObserving(): boolean {
    return this._isObserving;
  }
}

export const resizeManager = new ResizeManager();
