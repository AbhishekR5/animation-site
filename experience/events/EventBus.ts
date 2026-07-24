"use client";

/**
 * EventBus - Typed event bus, architecture only
 * Supports: emit, on, off, once
 * No scene implementation
 */

export type EventBusCallback<T = unknown> = (payload: T) => void;
export type Unsubscribe = () => void;

// Internal alias to avoid name collision with EventEmitter's EventCallback export
type BusCallback<T = unknown> = (payload: T) => void;

export class EventBus<Events extends Record<string, unknown>> {
  private readonly listeners = new Map<keyof Events, Set<BusCallback>>();

  /**
   * Subscribe to event
   * @returns unsubscribe function
   */
  on<K extends keyof Events>(event: K, callback: BusCallback<Events[K]>): Unsubscribe {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(callback as BusCallback);

    return () => {
      this.off(event, callback);
    };
  }

  /**
   * Unsubscribe from event
   */
  off<K extends keyof Events>(event: K, callback: BusCallback<Events[K]>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(callback as BusCallback);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * Subscribe once, auto-unsubscribe after first emit
   * @returns unsubscribe function
   */
  once<K extends keyof Events>(event: K, callback: BusCallback<Events[K]>): Unsubscribe {
    const wrapper = (payload: Events[K]) => {
      off();
      callback(payload);
    };
    const off = this.on(event, wrapper as BusCallback<Events[K]>);
    return off;
  }

  /**
   * Emit event to all listeners
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;

    // Copy to array to allow mutation during emit (e.g., once removal)
    const callbacks = Array.from(set);
    callbacks.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        console.error(`[EventBus] Error in listener for "${String(event)}":`, err);
      }
    });
  }

  /**
   * Clear listeners for specific event or all
   */
  clear(event?: keyof Events): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * Check if event has listeners
   */
  has<K extends keyof Events>(event: K): boolean {
    const set = this.listeners.get(event);
    return !!set && set.size > 0;
  }

  /**
   * Get listener count for event or total
   */
  count<K extends keyof Events>(event?: K): number {
    if (event) {
      return this.listeners.get(event)?.size ?? 0;
    }
    let total = 0;
    Array.from(this.listeners.values()).forEach((set) => {
      total += set.size;
    });
    return total;
  }

  get listenerCount(): number {
    return this.count();
  }

  /**
   * Remove all listeners and reset
   */
  dispose(): void {
    this.clear();
  }
}

/**
 * Global typed event bus instance - for app-wide events
 * Consumers should define their own typed extensions via generic
 */
export const globalEventBus = new EventBus<Record<string, unknown>>();
