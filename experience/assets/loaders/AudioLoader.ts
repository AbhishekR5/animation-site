"use client";

import { BaseLoader } from "./BaseLoader";
import type { AssetDescriptor, AssetLoadOptions } from "../types";

/**
 * AudioLoader - Separate loader for audio assets
 * No actual asset loading yet - architecture only
 */

export type AudioAsset = {
  id: string;
  url: string;
  buffer?: AudioBuffer;
  meta?: Record<string, unknown>;
};

export class AudioLoader extends BaseLoader<AudioAsset> {
  readonly type = "audio" as const;
  readonly id = "audio-loader";

  async load(descriptor: AssetDescriptor, _options?: AssetLoadOptions): Promise<AudioAsset> {
    if (this.cache.has(descriptor.id)) {
      return this.cache.get(descriptor.id)!;
    }

    if (this.loading.has(descriptor.id)) {
      return this.loading.get(descriptor.id)!;
    }

    const promise = new Promise<AudioAsset>((_, reject) => {
      // Future: use THREE.AudioLoader or Web Audio API fetch + decode
      reject(new Error(`[AudioLoader] Asset loading not implemented yet: ${descriptor.id} (${descriptor.url})`));
    });

    return this.trackLoading(descriptor.id, promise);
  }
}

export const audioLoader = new AudioLoader();
