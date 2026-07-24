"use client";

import type { LoopCallback, Cleanup } from "@/experience/types";

type LoopSubscriber = {
  id: symbol;
  callback: LoopCallback;
  priority: number;
};

/**
 * Deterministic RAF loop - production ready
 * No demo logic, only scheduling infrastructure
 */
export class Loop {
  private rafId: number | null = null;
  private lastTime = 0;
  private subscribers = new Map<symbol, LoopSubscriber>();
  private isRunning = false;

  private readonly tick = (time: number) => {
    if (!this.isRunning) return;

    const elapsed = time / 1000;
    const delta = this.lastTime === 0 ? 0 : (time - this.lastTime) / 1000;
    this.lastTime = time;

    // Sort by priority (lower = earlier)
    const sorted = Array.from(this.subscribers.values()).sort(
      (a, b) => a.priority - b.priority
    );

    sorted.forEach((sub) => {
      sub.callback({ delta, elapsed, time });
    });

    this.rafId = requestAnimationFrame(this.tick);
  };

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTime = 0;
  }

  subscribe(callback: LoopCallback, priority = 0): Cleanup {
    const id = Symbol("loop-subscriber");
    this.subscribers.set(id, { id, callback, priority });

    return () => {
      this.subscribers.delete(id);
    };
  }

  dispose(): void {
    this.stop();
    this.subscribers.clear();
  }

  get running(): boolean {
    return this.isRunning;
  }

  get subscriberCount(): number {
    return this.subscribers.size;
  }
}

export const globalLoop = new Loop();
