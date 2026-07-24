"use client";

import * as THREE from "three";
import { BaseLoader } from "./BaseLoader";
import type { AssetDescriptor, AssetLoadOptions } from "../types";

/**
 * HDRLoader - Separate loader for HDR environment maps
 * No actual asset loading yet - architecture only
 */

export type HDRAsset = THREE.DataTexture | THREE.Texture;

export class HDRLoader extends BaseLoader<HDRAsset> {
  readonly type = "hdr" as const;
  readonly id = "hdr-loader";

  private _loader: unknown | null = null;

  async load(descriptor: AssetDescriptor, _options?: AssetLoadOptions): Promise<HDRAsset> {
    if (this.cache.has(descriptor.id)) {
      return this.cache.get(descriptor.id)!;
    }

    if (this.loading.has(descriptor.id)) {
      return this.loading.get(descriptor.id)!;
    }

    const promise = new Promise<HDRAsset>((_, reject) => {
      // Future: integrate RGBELoader / HDRLoader from three/examples/jsm
      reject(new Error(`[HDRLoader] Asset loading not implemented yet: ${descriptor.id} (${descriptor.url})`));
    });

    return this.trackLoading(descriptor.id, promise);
  }

  dispose(): void {
    Array.from(this.cache.values()).forEach((tex) => {
      (tex as THREE.Texture)?.dispose?.();
    });
    super.dispose();
    this._loader = null;
  }
}

export const hdrLoader = new HDRLoader();
