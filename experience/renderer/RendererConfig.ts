import * as THREE from "three";
import type { RenderConfig } from "@/experience/types";

export function createRendererConfig(
  canvas: HTMLCanvasElement,
  config: RenderConfig
): THREE.WebGLRendererParameters {
  return {
    canvas,
    antialias: config.antialias,
    alpha: config.alpha,
    powerPreference: config.powerPreference,
    stencil: config.stencil,
    depth: config.depth,
  };
}

export function applyRendererDefaults(renderer: THREE.WebGLRenderer): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}
