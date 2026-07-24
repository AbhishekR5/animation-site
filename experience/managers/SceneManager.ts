"use client";

import type { IManager } from "@/experience/interfaces";
import type { IScene, SceneUpdateContext } from "@/experience/interfaces/IScene";
import { appEvents } from "@/experience/events";

/**
 * SceneManager - Single Responsibility: scene lifecycle orchestration
 * No scene implementation, only interfaces and manager
 *
 * Features:
 * - Automatic scene registration (register() auto-initializes state)
 * - Lifecycle: load() -> mount() -> update() -> unmount() -> dispose()
 * - Active scene tracking
 * - Isolated error handling per scene
 */

type SceneState = {
  loaded: boolean;
  mounted: boolean;
  loading: boolean;
  mounting: boolean;
};

export type SceneManagerEvents = {
  "scene:registered": { id: string };
  "scene:unregistered": { id: string };
  "scene:loaded": { id: string };
  "scene:mounted": { id: string };
  "scene:unmounted": { id: string };
  "scene:disposed": { id: string };
  "scene:active": { from: string | null; to: string };
};

export class SceneManager implements IManager {
  readonly id = "scene";
  readonly enabled = true;

  private readonly _scenes = new Map<string, IScene>();
  private readonly _states = new Map<string, SceneState>();
  private _activeId: string | null = null;

  // --------------------------------------------------------------------------
  // Automatic Registration
  // --------------------------------------------------------------------------

  /**
   * Register a scene. Automatically creates state entry.
   * If scene id already exists, throws.
   */
  register(scene: IScene): void {
    if (!scene?.id) {
      throw new Error("[SceneManager] Scene must have id");
    }
    if (this._scenes.has(scene.id)) {
      throw new Error(`[SceneManager] Duplicate scene registration: ${scene.id}`);
    }

    this._scenes.set(scene.id, scene);
    this._states.set(scene.id, {
      loaded: false,
      mounted: false,
      loading: false,
      mounting: false,
    });

    appEvents.emit("scene:registered" as never, { id: scene.id } as never);
  }

  /**
   * Automatic batch registration - registers array of scenes
   */
  registerAll(scenes: IScene[]): void {
    scenes.forEach((s) => this.register(s));
  }

  unregister(id: string): boolean {
    const exists = this._scenes.has(id);
    if (!exists) return false;

    // Ensure proper lifecycle before removal if active
    if (this._activeId === id) {
      this._activeId = null;
    }

    const state = this._states.get(id);
    if (state?.mounted) {
      // Best effort unmount, fire-and-forget
      const scene = this._scenes.get(id);
      try {
        const result = scene?.unmount?.();
        if (result instanceof Promise) {
          result.catch((err) => console.error(`[SceneManager] unmount error for ${id}:`, err));
        }
      } catch (err) {
        console.error(`[SceneManager] unmount error for ${id}:`, err);
      }
    }

    this._scenes.delete(id);
    this._states.delete(id);

    appEvents.emit("scene:unregistered" as never, { id } as never);
    return true;
  }

  has(id: string): boolean {
    return this._scenes.has(id);
  }

  get<T extends IScene = IScene>(id: string): T | undefined {
    return this._scenes.get(id) as T | undefined;
  }

  getOrThrow<T extends IScene = IScene>(id: string): T {
    const scene = this._scenes.get(id) as T | undefined;
    if (!scene) throw new Error(`[SceneManager] Scene not found: ${id}`);
    return scene;
  }

  getAll<T extends IScene = IScene>(): T[] {
    return Array.from(this._scenes.values()) as T[];
  }

  getIds(): string[] {
    return Array.from(this._scenes.keys());
  }

  get activeId(): string | null {
    return this._activeId;
  }

  get activeScene(): IScene | null {
    if (!this._activeId) return null;
    return this._scenes.get(this._activeId) ?? null;
  }

  // --------------------------------------------------------------------------
  // Lifecycle - load()
  // --------------------------------------------------------------------------

  async load(id: string): Promise<void> {
    const scene = this.getOrThrow(id);
    const state = this._states.get(id);
    if (!state) return;
    if (state.loaded || state.loading) return;

    state.loading = true;
    try {
      await scene.load();
      state.loaded = true;
      appEvents.emit("scene:loaded" as never, { id } as never);
    } catch (err) {
      console.error(`[SceneManager] load failed for ${id}:`, err);
      throw err;
    } finally {
      state.loading = false;
    }
  }

  async loadAll(): Promise<void> {
    const ids = this.getIds();
    for (const id of ids) {
      await this.load(id);
    }
  }

  isLoaded(id: string): boolean {
    return this._states.get(id)?.loaded ?? false;
  }

  // --------------------------------------------------------------------------
  // Lifecycle - mount()
  // --------------------------------------------------------------------------

  async mount(id: string): Promise<void> {
    const scene = this.getOrThrow(id);
    const state = this._states.get(id);
    if (!state) return;

    if (state.mounted || state.mounting) return;

    // Ensure loaded before mount (automatic)
    if (!state.loaded) {
      await this.load(id);
    }

    state.mounting = true;
    try {
      await scene.mount();
      state.mounted = true;
      appEvents.emit("scene:mounted" as never, { id } as never);
    } catch (err) {
      console.error(`[SceneManager] mount failed for ${id}:`, err);
      throw err;
    } finally {
      state.mounting = false;
    }
  }

  async unmount(id: string): Promise<void> {
    const scene = this.getOrThrow(id);
    const state = this._states.get(id);
    if (!state?.mounted) return;

    try {
      await scene.unmount?.();
    } catch (err) {
      console.error(`[SceneManager] unmount failed for ${id}:`, err);
    } finally {
      if (this._states.get(id)) {
        this._states.set(id, {
          ...state,
          mounted: false,
          mounting: false,
        });
      }
      appEvents.emit("scene:unmounted" as never, { id } as never);
    }
  }

  async setActive(id: string): Promise<void> {
    if (!this._scenes.has(id)) {
      throw new Error(`[SceneManager] Cannot set active, scene not found: ${id}`);
    }
    if (this._activeId === id) return;

    const from = this._activeId;

    // Unmount previous active
    if (from) {
      await this.unmount(from).catch(() => {});
    }

    await this.mount(id);
    this._activeId = id;

    appEvents.emit("scene:active" as never, { from: from ?? null, to: id } as never);
  }

  isMounted(id: string): boolean {
    return this._states.get(id)?.mounted ?? false;
  }

  // --------------------------------------------------------------------------
  // Lifecycle - update()
  // --------------------------------------------------------------------------

  update(context: SceneUpdateContext): void;
  update(delta: number, elapsed: number, time?: number): void;
  update(
    deltaOrContext: number | SceneUpdateContext,
    elapsed?: number,
    time?: number
  ): void {
    const context: SceneUpdateContext =
      typeof deltaOrContext === "object"
        ? deltaOrContext
        : {
            delta: deltaOrContext,
            elapsed: elapsed ?? 0,
            time: time ?? (typeof performance !== "undefined" ? performance.now() : 0),
          };

    if (!this._activeId) return;
    const scene = this._scenes.get(this._activeId);
    if (!scene) return;

    try {
      scene.update(context);
    } catch (err) {
      console.error(`[SceneManager] update error for ${this._activeId}:`, err);
    }
  }

  // --------------------------------------------------------------------------
  // Lifecycle - dispose()
  // --------------------------------------------------------------------------

  dispose(): void {
    // Dispose in reverse registration order for safety
    const ids = this.getIds().reverse();

    ids.forEach((id) => {
      const scene = this._scenes.get(id);
      const state = this._states.get(id);

      if (state?.mounted) {
        try {
          const result = scene?.unmount?.();
          if (result instanceof Promise) {
            result.catch((err) =>
              console.error(`[SceneManager] unmount error during dispose for ${id}:`, err)
            );
          }
        } catch (err) {
          console.error(`[SceneManager] unmount error during dispose for ${id}:`, err);
        }
      }

      try {
        scene?.dispose();
      } catch (err) {
        console.error(`[SceneManager] dispose error for ${id}:`, err);
      }

      appEvents.emit("scene:disposed" as never, { id } as never);
    });

    this._scenes.clear();
    this._states.clear();
    this._activeId = null;
  }

  disposeScene(id: string): void {
    const scene = this._scenes.get(id);
    if (!scene) return;

    if (this._activeId === id) {
      this._activeId = null;
    }

    try {
      const state = this._states.get(id);
      if (state?.mounted) {
        const result = scene.unmount?.();
        if (result instanceof Promise) {
          result.catch((err) =>
            console.error(`[SceneManager] unmount error for ${id}:`, err)
          );
        }
      }
      scene.dispose();
    } catch (err) {
      console.error(`[SceneManager] disposeScene error for ${id}:`, err);
    } finally {
      this._scenes.delete(id);
      this._states.delete(id);
      appEvents.emit("scene:disposed" as never, { id } as never);
    }
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  get size(): number {
    return this._scenes.size;
  }

  getState(id: string): SceneState | undefined {
    const s = this._states.get(id);
    return s ? { ...s } : undefined;
  }
}

export const sceneManager = new SceneManager();
