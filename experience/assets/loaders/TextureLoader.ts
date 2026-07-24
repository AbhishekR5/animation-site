"use client";

import * as THREE from "three";
import { BaseLoader } from "./BaseLoader";
import type { AssetDescriptor, AssetLoadOptions } from "../types";

/**
 * TextureLoader - Separate loader, architecture only
 * No actual asset loading yet - stubbed for future THREE.TextureLoader integration
 */

export class TextureLoader extends BaseLoader<THREE.Texture> {
  readonly type = "texture" as const;
  readonly id = "texture-loader";

  // Placeholder for future THREE.TextureLoader instance
  private _loader: THREE.TextureLoader | null = null;

  private get loader(): THREE.TextureLoader {
    if (!this._loader) {
      this._loader = new THREE.TextureLoader();
    }
    return this._loader;
  }

  async load(descriptor: AssetDescriptor, _options?: AssetLoadOptions): Promise<THREE.Texture> {
    // Architecture only - no loading yet
    // Future implementation will use this.loader.loadAsync(descriptor.url)

    if (this.cache.has(descriptor.id)) {
      return this.cache.get(descriptor.id)!;
    }

    if (this.loading.has(descriptor.id)) {
      return this.loading.get(descriptor.id)!;
    }

    const promise = new Promise<THREE.Texture>((_, reject) => {
      // Intentionally not loading - coordination layer only
      reject(new Error(`[TextureLoader] Asset loading not implemented yet: ${descriptor.id} (${descriptor.url})`));
    });

    return this.trackLoading(descriptor.id, promise);
  }

  dispose(): void {
    // Dispose cached textures
    Array.from(this.cache.values()).forEach((tex) => {
      tex.dispose();
    });
    super.dispose();
    this._loader = null;
  }
}

export const textureLoader = new TextureLoader();
