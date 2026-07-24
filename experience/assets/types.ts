/**
 * Asset system types - architecture only, no loading implementation
 */

export type AssetType = "texture" | "model" | "hdr" | "audio" | "font" | "other";

export type AssetDescriptor = {
  id: string;
  url: string;
  type: AssetType;
  preload?: boolean;
  meta?: Record<string, unknown>;
};

export type AssetLoadOptions = {
  priority?: number;
  cache?: boolean;
  signal?: AbortSignal;
};

export type AssetStatus = "idle" | "loading" | "loaded" | "error" | "unloaded";

export type AssetRecord<T = unknown> = {
  id: string;
  descriptor: AssetDescriptor;
  status: AssetStatus;
  data?: T;
  error?: Error;
  loadedAt?: number;
};

export type AssetProgress = {
  id: string;
  loaded: number;
  total: number;
  progress: number;
};

export interface IAssetLoader<T = unknown> {
  readonly type: AssetType;
  readonly id: string;
  load(descriptor: AssetDescriptor, options?: AssetLoadOptions): Promise<T>;
  unload(id: string): void;
  has(id: string): boolean;
  get(id: string): T | undefined;
  clear(): void;
  dispose(): void;
}
