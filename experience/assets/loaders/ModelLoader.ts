"use client";

import { BaseLoader } from "./BaseLoader";
import type { AssetDescriptor, AssetLoadOptions } from "../types";

/**
 * ModelLoader - Separate loader for GLTF/GLB/FBX etc.
 * No actual asset loading yet - architecture only
 */

export type ModelAsset = {
  id: string;
  url: string;
  scene?: unknown;
  scenes?: unknown[];
  animations?: unknown[];
  meta?: Record<string, unknown>;
};

export class ModelLoader extends BaseLoader<ModelAsset> {
  readonly type = "model" as const;
  readonly id = "model-loader";

  async load(descriptor: AssetDescriptor, _options?: AssetLoadOptions): Promise<ModelAsset> {
    if (this.cache.has(descriptor.id)) {
      return this.cache.get(descriptor.id)!;
    }

    if (this.loading.has(descriptor.id)) {
      return this.loading.get(descriptor.id)!;
    }

    const promise = new Promise<ModelAsset>((_, reject) => {
      // Future: integrate GLTFLoader, FBXLoader, etc.
      reject(new Error(`[ModelLoader] Asset loading not implemented yet: ${descriptor.id} (${descriptor.url})`));
    });

    return this.trackLoading(descriptor.id, promise);
  }
}

export const modelLoader = new ModelLoader();
