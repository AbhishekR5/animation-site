"use client";

import { Clock, type ClockTick } from "./Clock";
import type { Cleanup } from "@/experience/types";

/**
 * RenderLoop - Single Responsibility: requestAnimationFrame scheduling
 * No scene, no camera, no renderer, no assets, no visuals
 * Delegates time tracking to Clock
 */

export type RenderLoopCallback = (tick: ClockTick) => void;

type Subscriber = {
  id: symbol;
  callback: RenderLoopCallback;
  priority: number;
};

export class RenderLoop {
  private readonly clock: Clock;
  private readonly subscribers = new Map<symbol, Subscriber>();
  private rafId: number | null = null;
  private _isRunning = false;

  constructor(clock?: Clock) {
    this.clock = clock ?? new Clock();
  }

  private readonly onFrame = (time: number): void => {
    if (!this._isRunning) return;

    const tick = this.clock.tick(time);

    const ordered = Array.from(this.subscribers.values()).sort(
      (a, b) => a.priority - b.priority
    );

    ordered.forEach((sub) => {
      try {
        sub.callback(tick);
      } catch (err) {
        console.error("[RenderLoop] subscriber error:", err);
      }
    });

    this.rafId = requestAnimationFrame(this.onFrame);
  };

  start(): void {
    if (this._isRunning) return;
    this._isRunning = true;
    this.clock.start();
    this.rafId = requestAnimationFrame(this.onFrame);
  }

  stop(): void {
    if (!this._isRunning) return;
    this._isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clock.stop();
  }

  subscribe(callback: RenderLoopCallback, priority = 0): Cleanup {
    const id = Symbol("render-loop-subscriber");
    this.subscribers.set(id, { id, callback, priority });

    return () => {
      this.subscribers.delete(id);
    };
  }

  dispose(): void {
    this.stop();
    this.subscribers.clear();
    this.clock.dispose();
  }

  get isRunning(): boolean {
    return this._isRunning;
  }

  get count(): number {
    return this.subscribers.size;
  }

  get clockInstance(): Clock {
    return this.clock;
  }
}

// Internal alias for local usage - not exported to avoid collision with @/experience/types LoopCallback
type LoopCallback = RenderLoopCallback;
