"use client";

import type { IManager } from "@/experience/interfaces";
import type {
  AssetDescriptor,
  AssetLoadOptions,
  AssetType,
  IAssetLoader,
  AssetRecord,
  AssetStatus,
} from "./types";
import { TextureLoader } from "./loaders/TextureLoader";
import { ModelLoader } from "./loaders/ModelLoader";
import { HDRLoader } from "./loaders/HDRLoader";
import { AudioLoader } from "./loaders/AudioLoader";
import { FontLoader } from "./loaders/FontLoader";

/**
 * AssetManager - Single Responsibility: coordination only
 * No direct asset loading - delegates to separate loaders
 * Architecture: registers loaders per AssetType, tracks records, exposes unified API
 */

export class AssetManager implements IManager {
  readonly id = "asset";
  readonly enabled = true;

  private readonly loaders = new Map<AssetType, IAssetLoader<unknown>>();
  private readonly records = new Map<string, AssetRecord>();
  private readonly descriptors = new Map<string, AssetDescriptor>();

  constructor() {
    // Automatic registration of separate loaders - coordination only
    this.registerLoader(new TextureLoader());
    this.registerLoader(new ModelLoader());
    this.registerLoader(new HDRLoader());
    this.registerLoader(new AudioLoader());
    this.registerLoader(new FontLoader());
  }

  // --------------------------------------------------------------------------
  // Loader Coordination
  // --------------------------------------------------------------------------

  registerLoader<T>(loader: IAssetLoader<T>): void {
    this.loaders.set(loader.type, loader as IAssetLoader<unknown>);
  }

  getLoader<T = unknown>(type: AssetType): IAssetLoader<T> | undefined {
    return this.loaders.get(type) as IAssetLoader<T> | undefined;
  }

  hasLoader(type: AssetType): boolean {
    return this.loaders.has(type);
  }

  getLoaders(): IAssetLoader[] {
    return Array.from(this.loaders.values());
  }

  // --------------------------------------------------------------------------
  // Asset Registration / Tracking (no loading)
  // --------------------------------------------------------------------------

  register(descriptor: AssetDescriptor): void {
    if (!descriptor?.id) throw new Error("[AssetManager] Descriptor must have id");
    if (!descriptor?.url) throw new Error("[AssetManager] Descriptor must have url");
    if (!descriptor?.type) throw new Error("[AssetManager] Descriptor must have type");

    if (this.descriptors.has(descriptor.id)) {
      throw new Error(`[AssetManager] Duplicate asset id: ${descriptor.id}`);
    }

    this.descriptors.set(descriptor.id, { ...descriptor });
    this.records.set(descriptor.id, {
      id: descriptor.id,
      descriptor: { ...descriptor },
      status: "idle",
    });
  }

  registerAll(descriptors: AssetDescriptor[]): void {
    descriptors.forEach((d) => this.register(d));
  }

  unregister(id: string): boolean {
    this.unload(id);
    const a = this.descriptors.delete(id);
    const b = this.records.delete(id);
    return a || b;
  }

  getDescriptor(id: string): AssetDescriptor | undefined {
    const d = this.descriptors.get(id);
    return d ? { ...d } : undefined;
  }

  getRecord<T = unknown>(id: string): AssetRecord<T> | undefined {
    const r = this.records.get(id) as AssetRecord<T> | undefined;
    return r ? { ...r } : undefined;
  }

  getAllRecords(): AssetRecord[] {
    return Array.from(this.records.values()).map((r) => ({ ...r }));
  }

  getAllDescriptors(): AssetDescriptor[] {
    return Array.from(this.descriptors.values()).map((d) => ({ ...d }));
  }

  has(id: string): boolean {
    return this.records.has(id);
  }

  getStatus(id: string): AssetStatus | undefined {
    return this.records.get(id)?.status;
  }

  isLoaded(id: string): boolean {
    return this.records.get(id)?.status === "loaded";
  }

  // --------------------------------------------------------------------------
  // Coordinated Loading (delegates to loaders, no direct loading)
  // --------------------------------------------------------------------------

  async load<T = unknown>(id: string, options?: AssetLoadOptions): Promise<T> {
    const descriptor = this.descriptors.get(id);
    if (!descriptor) {
      throw new Error(`[AssetManager] Descriptor not found: ${id}`);
    }

    const loader = this.loaders.get(descriptor.type);
    if (!loader) {
      throw new Error(`[AssetManager] No loader registered for type: ${descriptor.type}`);
    }

    const record = this.records.get(id);
    if (record) {
      record.status = "loading";
    }

    try {
      const data = (await loader.load(descriptor, options)) as T;

      if (this.records.has(id)) {
        this.records.set(id, {
          id,
          descriptor,
          status: "loaded",
          data,
          loadedAt: Date.now(),
        });
      }

      return data;
    } catch (err) {
      if (this.records.has(id)) {
        this.records.set(id, {
          id,
          descriptor,
          status: "error",
          error: err instanceof Error ? err : new Error(String(err)),
        });
      }
      throw err;
    }
  }

  async loadAll(options?: AssetLoadOptions): Promise<Map<string, unknown>> {
    const results = new Map<string, unknown>();
    const ids = Array.from(this.descriptors.keys());

    // Sequential to respect priority if provided, else parallel could be done
    // For architecture: run all, collect, don't fail fast
    for (const id of ids) {
      try {
        const data = await this.load(id, options);
        results.set(id, data);
      } catch {
        // error already tracked in record
      }
    }

    return results;
  }

  async loadByType(type: AssetType, options?: AssetLoadOptions): Promise<Map<string, unknown>> {
    const results = new Map<string, unknown>();
    const descriptors = Array.from(this.descriptors.values()).filter((d) => d.type === type);

    for (const desc of descriptors) {
      try {
        const data = await this.load(desc.id, options);
        results.set(desc.id, data);
      } catch {
        // tracked
      }
    }

    return results;
  }

  // --------------------------------------------------------------------------
  // Access (from loaders cache or records)
  // --------------------------------------------------------------------------

  get<T = unknown>(id: string): T | undefined {
    const record = this.records.get(id);
    if (record?.data) return record.data as T;

    const descriptor = this.descriptors.get(id);
    if (!descriptor) return undefined;

    const loader = this.loaders.get(descriptor.type);
    return loader?.get(id) as T | undefined;
  }

  // --------------------------------------------------------------------------
  // Unload / Dispose - coordination only
  // --------------------------------------------------------------------------

  unload(id: string): void {
    const descriptor = this.descriptors.get(id);
    if (descriptor) {
      const loader = this.loaders.get(descriptor.type);
      loader?.unload(id);
    }

    const record = this.records.get(id);
    if (record) {
      record.status = "unloaded";
      record.data = undefined;
    }
  }

  clear(): void {
    Array.from(this.loaders.values()).forEach((loader) => loader.clear());
    this.records.forEach((record) => {
      record.status = "unloaded";
      record.data = undefined;
    });
  }

  dispose(): void {
    Array.from(this.loaders.values()).forEach((loader) => loader.dispose());
    this.loaders.clear();
    this.descriptors.clear();
    this.records.clear();
  }

  get size(): number {
    return this.records.size;
  }

  get loadedCount(): number {
    return Array.from(this.records.values()).filter((r) => r.status === "loaded").length;
  }
}

export const assetManager = new AssetManager();
