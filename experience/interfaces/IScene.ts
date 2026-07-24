import type { IDisposable } from "./index";

/**
 * IScene - Scene contract only, no implementation
 * Lifecycle: load() -> mount() -> update() loop -> unmount() -> dispose()
 * No THREE.Scene, no visuals, no camera
 */

export type SceneUpdateContext = {
  delta: number;
  elapsed: number;
  time: number;
};

export interface IScene extends IDisposable {
  readonly id: string;
  readonly enabled?: boolean;

  /**
   * Load resources, async preparation
   * Called once before first mount
   */
  load(): Promise<void> | void;

  /**
   * Attach scene to engine, make active
   */
  mount(): Promise<void> | void;

  /**
   * Per-frame update
   */
  update(context: SceneUpdateContext): void;

  /**
   * Optional unmount, opposite of mount
   */
  unmount?(): Promise<void> | void;
}
