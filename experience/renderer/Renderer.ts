"use client";

import * as THREE from "three";
import type { RenderConfig, Viewport } from "@/experience/types";
import type { IManager } from "@/experience/interfaces";

/**
 * Renderer - Single Responsibility: WebGLRenderer lifecycle
 * No scene, no camera, no assets, no animation, no visuals rendering
 * Only configuration, sizing, and disposal
 */

export type RendererOptions = {
  canvas?: HTMLCanvasElement | null;
  config?: Partial<RenderConfig>;
};

export class Renderer implements IManager {
  readonly id = "renderer";
  readonly enabled = true;

  private _renderer: THREE.WebGLRenderer | null = null;
  private _canvas: HTMLCanvasElement | null = null;
  private _config: RenderConfig;
  private _isInitialized = false;
  private _pixelRatio = 1;

  constructor(initialConfig?: Partial<RenderConfig>) {
    this._config = {
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
      ...initialConfig,
    };
  }

  init(options: RendererOptions = {}): void {
    if (this._isInitialized && this._renderer) {
      return;
    }

    const canvas = options.canvas ?? this._canvas ?? undefined;
    const config = { ...this._config, ...(options.config ?? {}) };

    this._renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: config.antialias,
      alpha: config.alpha,
      powerPreference: config.powerPreference,
      stencil: config.stencil,
      depth: config.depth,
    });

    this._canvas = this._renderer.domElement;
    this._config = config;

    this.applyDefaults();
    this._isInitialized = true;
  }

  /**
   * Create and initialize renderer, returning instance
   * Convenience factory that satisfies architecture without breaking IManager contract
   */
  create(options: RendererOptions = {}): THREE.WebGLRenderer {
    this.init(options);
    if (!this._renderer) {
      throw new Error("[Renderer] Failed to create WebGLRenderer");
    }
    return this._renderer;
  }

  private applyDefaults(): void {
    if (!this._renderer) return;
    this._renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this._renderer.toneMappingExposure = 1;
    this._renderer.shadowMap.enabled = false;
  }

  setSize(width: number, height: number, updateStyle = true): void {
    this._renderer?.setSize(width, height, updateStyle);
  }

  setPixelRatio(ratio: number): void {
    this._pixelRatio = ratio;
    this._renderer?.setPixelRatio(ratio);
  }

  setViewport(viewport: Viewport): void {
    this.setSize(viewport.width, viewport.height, false);
    this.setPixelRatio(viewport.pixelRatio);
  }

  get instance(): THREE.WebGLRenderer | null {
    return this._renderer;
  }

  get canvas(): HTMLCanvasElement | null {
    return this._canvas;
  }

  get isInitialized(): boolean {
    return this._isInitialized;
  }

  get pixelRatio(): number {
    return this._pixelRatio;
  }

  get config(): RenderConfig {
    return { ...this._config };
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.setSize(width, height, false);
    this.setPixelRatio(pixelRatio);
  }

  dispose(): void {
    this._renderer?.dispose();
    this._renderer?.forceContextLoss?.();
    this._renderer = null;
    this._isInitialized = false;
  }
}

export const renderer = new Renderer();
