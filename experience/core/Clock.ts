"use client";

/**
 * Clock - Single Responsibility: time tracking
 * No scene, no camera, no assets, no animation, no visuals
 * Provides delta / elapsed calculation independent of rendering
 */

export type ClockTick = {
  delta: number;
  elapsed: number;
  time: number;
};

export class Clock {
  private _startTime = 0;
  private _lastTime = 0;
  private _elapsed = 0;
  private _delta = 0;
  private _running = false;
  private _scale = 1;

  constructor() {
    this.reset();
  }

  start(): void {
    if (this._running) return;
    const now = this.now();
    this._startTime = now - this._elapsed * 1000;
    this._lastTime = now;
    this._running = true;
  }

  stop(): void {
    if (!this._running) return;
    this._elapsed += (this.now() - this._lastTime) / 1000;
    this._running = false;
    this._delta = 0;
  }

  reset(): void {
    const now = this.now();
    this._startTime = now;
    this._lastTime = now;
    this._elapsed = 0;
    this._delta = 0;
    this._running = false;
  }

  /**
   * Advance clock and compute delta / elapsed
   * @param time - domHighResTimestamp ms (from rAF) or performance.now()
   */
  tick(time?: number): ClockTick {
    const current = time ?? this.now();

    if (!this._running) {
      // If not running but tick called, treat as start
      this._startTime = current - this._elapsed * 1000;
      this._lastTime = current;
      this._running = true;
      this._delta = 0;
      return { delta: 0, elapsed: this._elapsed, time: current };
    }

    const rawDelta = (current - this._lastTime) / 1000;
    this._delta = rawDelta * this._scale;
    this._elapsed += this._delta;
    this._lastTime = current;

    return {
      delta: this._delta,
      elapsed: this._elapsed,
      time: current,
    };
  }

  getDelta(): number {
    return this._delta;
  }

  getElapsed(): number {
    return this._elapsed;
  }

  getTime(): number {
    return this._lastTime;
  }

  get isRunning(): boolean {
    return this._running;
  }

  get scale(): number {
    return this._scale;
  }

  set scale(value: number) {
    this._scale = value;
  }

  dispose(): void {
    this.stop();
    this.reset();
  }

  private now(): number {
    if (typeof performance !== "undefined" && performance.now) {
      return performance.now();
    }
    return Date.now();
  }
}
