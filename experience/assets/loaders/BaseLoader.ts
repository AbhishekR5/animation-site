"use client";

import type { AssetDescriptor, AssetLoadOptions, AssetType, IAssetLoader } from "../types";

/**
 * BaseLoader - abstract coordination layer, no actual loading yet
 * Each concrete loader extends this and will implement loading later
 */

export abstract class BaseLoader<T = unknown> implements IAssetLoader<T> {
  abstract readonly type: AssetType;
  abstract readonly id: string;

  protected readonly cache = new Map<string, T>();
  protected readonly loading = new Map<string, Promise<T>>();

  abstract load(descriptor: AssetDescriptor, options?: AssetLoadOptions): Promise<T>;

  unload(id: string): void {
    this.cache.delete(id);
    this.loading.delete(id);
  }

  has(id: string): boolean {
    return this.cache.has(id);
  }

  get(id: string): T | undefined {
    return this.cache.get(id);
  }

  clear(): void {
    this.cache.clear();
    this.loading.clear();
  }

  dispose(): void {
    this.clear();
  }

  protected setCache(id: string, data: T): void {
    this.cache.set(id, data);
  }

  protected getCache(id: string): T | undefined {
    return this.cache.get(id);
  }

  protected trackLoading(id: string, promise: Promise<T>): Promise<T> {
    this.loading.set(id, promise);
    promise
      .then((data) => {
        this.setCache(id, data);
      })
      .catch(() => {
        // error handled by caller
      })
      .finally(() => {
        this.loading.delete(id);
      });
    return promise;
  }
}
