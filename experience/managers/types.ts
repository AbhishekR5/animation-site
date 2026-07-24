import type { IManager } from "@/experience/interfaces";
import type { IScene, SceneUpdateContext } from "@/experience/interfaces/IScene";

export interface IRenderManager extends IManager {
  setDpr(dpr: number | [number, number]): void;
}

export interface ICameraManager extends IManager {
  setActive(id: string): void;
  getActive(): string | null;
}

export interface ISceneManager extends IManager {
  register(scene: IScene): void;
  unregister(id: string): boolean;
  has(id: string): boolean;
  get<T extends IScene = IScene>(id: string): T | undefined;
  getAll(): IScene[];
  load(id: string): Promise<void>;
  mount(id: string): Promise<void>;
  unmount(id: string): Promise<void>;
  setActive(id: string): Promise<void>;
  update(context: SceneUpdateContext): void;
  update(delta: number, elapsed: number, time?: number): void;
}

export interface IAssetManager extends IManager {
  isLoaded(url: string): boolean;
}

export interface IScrollManager extends IManager {
  getProgress(): number;
}
