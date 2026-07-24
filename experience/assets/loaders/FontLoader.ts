"use client";

import { BaseLoader } from "./BaseLoader";
import type { AssetDescriptor, AssetLoadOptions } from "../types";

/**
 * FontLoader - Separate loader for fonts (JSON, WOFF, etc.)
 * No actual asset loading yet - architecture only
 */

export type FontAsset = {
  id: string;
  url: string;
  family?: string;
  data?: unknown;
  meta?: Record<string, unknown>;
};

export class FontLoader extends BaseLoader<FontAsset> {
  readonly type = "font" as const;
  readonly id = "font-loader";

  async load(descriptor: AssetDescriptor, _options?: AssetLoadOptions): Promise<FontAsset> {
    if (this.cache.has(descriptor.id)) {
      return this.cache.get(descriptor.id)!;
    }

    if (this.loading.has(descriptor.id)) {
      return this.loading.get(descriptor.id)!;
    }

    const promise = new Promise<FontAsset>((_, reject) => {
      // Future: integrate THREE.FontLoader, or Web Font loading via FontFace API
      reject(new Error(`[FontLoader] Asset loading not implemented yet: ${descriptor.id} (${descriptor.url})`));
    });

    return this.trackLoading(descriptor.id, promise);
  }
}

export const fontLoader = new FontLoader();
