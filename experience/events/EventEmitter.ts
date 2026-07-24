/**
 * Typed EventEmitter - foundation event bus
 * Framework-agnostic, usable in both R3F and DOM layers
 */

export type EventCallback<T = unknown> = (payload: T) => void;

export class EventEmitter<Events extends Record<string, unknown>> {
  private readonly listeners = new Map<keyof Events, Set<EventCallback>>();

  on<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(callback as EventCallback);

    return () => this.off(event, callback);
  }

  off<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(callback as EventCallback);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    Array.from(set).forEach((cb) => {
      cb(payload);
    });
  }

  once<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): () => void {
    const off = this.on(event, (payload) => {
      off();
      callback(payload);
    });
    return off;
  }

  clear(event?: keyof Events): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  get listenerCount(): number {
    let total = 0;
    Array.from(this.listeners.values()).forEach((set) => {
      total += set.size;
    });
    return total;
  }
}
