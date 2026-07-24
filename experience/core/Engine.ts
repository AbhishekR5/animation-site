"use client";

import { Loop } from "./Loop";
import { Registry } from "../registry";
import type { IManager, IModule } from "../interfaces";

/**
 * Central Engine - foundation only, no scene logic
 * Orchestrates managers, loop and lifecycle.
 */
export class Engine {
  private static instance: Engine | null = null;

  readonly loop: Loop;
  readonly managers: Registry<IManager>;
  readonly modules: Registry<IModule>;
  private _isInitialized = false;
  private _isDisposed = false;

  private constructor() {
    this.loop = new Loop();
    this.managers = new Registry<IManager>("Manager");
    this.modules = new Registry<IModule>("Module");
  }

  static getInstance(): Engine {
    if (!Engine.instance) {
      Engine.instance = new Engine();
    }
    return Engine.instance;
  }

  async init(): Promise<void> {
    if (this._isInitialized || this._isDisposed) return;

    const managerInits: Promise<void>[] = [];
    Array.from(this.managers.values()).forEach((manager) => {
      const result = manager.init?.();
      if (result instanceof Promise) managerInits.push(result);
    });
    await Promise.all(managerInits);

    const moduleInits: Promise<void>[] = [];
    Array.from(this.modules.values()).forEach((mod) => {
      const result = mod.init?.();
      if (result instanceof Promise) moduleInits.push(result);
    });
    await Promise.all(moduleInits);

    this.loop.start();
    this._isInitialized = true;
  }

  dispose(): void {
    if (this._isDisposed) return;

    this.loop.dispose();

    Array.from(this.managers.values()).forEach((manager) => {
      manager.dispose();
    });
    this.managers.clear();

    Array.from(this.modules.values()).forEach((mod) => {
      mod.dispose();
    });
    this.modules.clear();

    this._isDisposed = true;
    Engine.instance = null;
  }

  registerManager(manager: IManager): void {
    this.managers.register(manager.id, manager);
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
}

export const getEngine = (): Engine => Engine.getInstance();
