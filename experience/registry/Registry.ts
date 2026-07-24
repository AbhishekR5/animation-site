/**
 * Generic Registry - foundation pattern for managers, controllers, assets
 * Production-safe with duplicate guards and typed access
 */

export class Registry<T> {
  private readonly map = new Map<string, T>();
  private readonly label: string;

  constructor(label = "Registry") {
    this.label = label;
  }

  register(id: string, item: T): void {
    if (this.map.has(id)) {
      throw new Error(`[${this.label}] Duplicate registration: "${id}"`);
    }
    this.map.set(id, item);
  }

  unregister(id: string): boolean {
    return this.map.delete(id);
  }

  get(id: string): T | undefined {
    return this.map.get(id);
  }

  getOrThrow(id: string): T {
    const item = this.map.get(id);
    if (!item) {
      throw new Error(`[${this.label}] Item not found: "${id}"`);
    }
    return item;
  }

  has(id: string): boolean {
    return this.map.has(id);
  }

  values(): IterableIterator<T> {
    return this.map.values();
  }

  entries(): IterableIterator<[string, T]> {
    return this.map.entries();
  }

  keys(): IterableIterator<string> {
    return this.map.keys();
  }

  clear(): void {
    this.map.clear();
  }

  get size(): number {
    return this.map.size;
  }

  toArray(): T[] {
    return Array.from(this.map.values());
  }
}
