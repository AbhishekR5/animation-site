"use client";

import { Clock } from "./Clock";
import { RenderLoop } from "./RenderLoop";
import { Renderer } from "../renderer/Renderer";
import { ResizeManager } from "../managers/ResizeManager";
import { Registry } from "../registry";
import type { IManager, IModule } from "../interfaces";

/**
 * ExperienceManager - Single Responsibility: engine orchestration
 * No scene, no camera, no assets, no animation, no visuals
 * Only lifecycle coordination of engine subsystems
 */

export class ExperienceManager {
  private static _instance: ExperienceManager | null = null;

  readonly clock: Clock;
  readonly loop: RenderLoop;
  readonly renderer: Renderer;
  readonly resize: ResizeManager;

  readonly managers: Registry<IManager>;
  readonly modules: Registry<IModule>;

  private _isInitialized = false;
  private _isDisposed = false;
  private _canvas: HTMLCanvasElement | null = null;

  private constructor() {
    this.clock = new Clock();
    this.loop = new RenderLoop(this.clock);
    this.renderer = new Renderer();
    this.resize = new ResizeManager();

    this.managers = new Registry<IManager>("ExperienceManager.Managers");
    this.modules = new Registry<IModule>("ExperienceManager.Modules");

    // Register core subsystems as managers where applicable
    this.managers.register(this.renderer.id, this.renderer);
    this.managers.register(this.resize.id, this.resize);
  }

  static getInstance(): ExperienceManager {
    if (!ExperienceManager._instance) {
      ExperienceManager._instance = new ExperienceManager();
    }
    return ExperienceManager._instance;
  }

  static resetInstance(): void {
    ExperienceManager._instance = null;
  }

  async init(canvas?: HTMLCanvasElement | null): Promise<void> {
    if (this._isInitialized || this._isDisposed) return;

    if (canvas) {
      this._canvas = canvas;
      this.renderer.init({ canvas });
    }

    // Initialize resize observation (window by default)
    if (typeof window !== "undefined") {
      this.resize.init(window);
    }

    // Initialize all additional registered managers
    const extraManagers = Array.from(this.managers.values()).filter(
      (m) => m.id !== this.renderer.id && m.id !== this.resize.id
    );

    const initTasks: Promise<void>[] = [];
    extraManagers.forEach((manager) => {
      const result = manager.init?.();
      if (result instanceof Promise) initTasks.push(result);
    });
    await Promise.all(initTasks);

    // Initialize modules
    const moduleTasks: Promise<void>[] = [];
    Array.from(this.modules.values()).forEach((mod) => {
      const result = mod.init?.();
      if (result instanceof Promise) moduleTasks.push(result);
    });
    await Promise.all(moduleTasks);

    this.loop.start();
    this._isInitialized = true;
  }

  registerManager(manager: IManager): void {
    this.managers.register(manager.id, manager);
  }

  unregisterManager(id: string): boolean {
    // Prevent unregistering core internals via this path
    if (id === this.renderer.id || id === this.resize.id) {
      return false;
    }
    return this.managers.unregister(id);
  }

  registerModule(name: string, mod: IModule): void {
    this.modules.register(name, mod);
  }

  get isInitialized(): boolean {
    return this._isInitialized;
  }

  get isDisposed(): boolean {
    return this._isDisposed;
  }

  dispose(): void {
    if (this._isDisposed) return;

    this.loop.dispose();

    // Dispose extra managers first, then core
    Array.from(this.managers.values()).forEach((manager) => {
      if (manager.id !== this.renderer.id && manager.id !== this.resize.id) {
        manager.dispose();
      }
    });

    this.resize.dispose();
    this.renderer.dispose();

    this.managers.clear();
    this.clock.dispose();

    Array.from(this.modules.values()).forEach((mod) => mod.dispose());
    this.modules.clear();

    this._canvas = null;
    this._isDisposed = true;
    this._isInitialized = false;
    ExperienceManager._instance = null;
  }
}

// Convenience singleton accessors
export const getExperienceManager = (): ExperienceManager => ExperienceManager.getInstance();
export const experienceManager = ExperienceManager.getInstance();
