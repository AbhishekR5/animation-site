/**
 * Core Interfaces - Production foundation contracts
 * No implementation, only contracts.
 */

export * from "./IScene";

export interface IDisposable {
  dispose(): void;
}

export interface IInitializable {
  init(): void | Promise<void>;
}

export interface IUpdatable {
  update(delta: number, elapsed: number): void;
}

export interface IResizable {
  resize(width: number, height: number, pixelRatio: number): void;
}

export interface IManager extends IDisposable, Partial<IInitializable>, Partial<IUpdatable>, Partial<IResizable> {
  readonly id: string;
  readonly enabled: boolean;
}

export interface IController extends IDisposable {
  readonly id: string;
  attach(): void;
  detach(): void;
}

export interface IModule extends IDisposable, Partial<IInitializable> {
  readonly name: string;
}

export type ModuleConstructor<T extends IModule = IModule> = new (...args: unknown[]) => T;
