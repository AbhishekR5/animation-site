"use client";

import * as THREE from "three";
import type { ICameraManager } from "@/experience/managers/types";
import { appEvents } from "@/experience/events";
import type {
  Vec3Tuple,
  CameraPreset,
  CameraMarker,
  CameraTarget,
  CameraManagerConfig,
  InterpolationOptions,
  EasingType,
  EasingFunction,
} from "./types";
import { DEFAULT_CAMERA_CONFIG } from "./types";

/**
 * CameraManager - Single Responsibility: PerspectiveCamera lifecycle + presets + targets + markers + smooth interpolation
 * No GSAP, No scene, No visuals - pure camera architecture
 */

type InterpolationState = {
  startPosition: THREE.Vector3;
  endPosition: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  startFov: number;
  endFov: number;
  duration: number;
  elapsed: number;
  easing: EasingFunction;
  onComplete?: () => void;
  fromPreset: string | null;
  toPreset: string | null;
};

const EASING_FUNCTIONS: Record<EasingType, EasingFunction> = {
  linear: (t) => t,
  easeInQuad: (t) => t * t,
  easeOutQuad: (t) => t * (2 - t),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInCubic: (t) => t * t * t,
  easeOutCubic: (t) => {
    const t1 = t - 1;
    return t1 * t1 * t1 + 1;
  },
  easeInOutCubic: (t) =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
};

function tupleToVector3(tuple: Vec3Tuple, target?: THREE.Vector3): THREE.Vector3 {
  if (target) {
    target.set(tuple[0], tuple[1], tuple[2]);
    return target;
  }
  return new THREE.Vector3(tuple[0], tuple[1], tuple[2]);
}

function resolveEasing(easing?: EasingType | EasingFunction): EasingFunction {
  if (!easing) return EASING_FUNCTIONS.easeInOutCubic;
  if (typeof easing === "function") return easing;
  return EASING_FUNCTIONS[easing] ?? EASING_FUNCTIONS.easeInOutCubic;
}

export class CameraManager implements ICameraManager {
  readonly id = "camera";
  readonly enabled = true;

  // Core camera - PerspectiveCamera only
  private readonly _camera: THREE.PerspectiveCamera;
  private readonly _target: THREE.Vector3;
  private readonly _defaultConfig: CameraManagerConfig;

  // Registries - presets, markers, targets
  private readonly _presets = new Map<string, CameraPreset>();
  private readonly _markers = new Map<string, CameraMarker>();
  private readonly _targets = new Map<string, CameraTarget>();
  private readonly _externalCameras = new Map<string, THREE.Camera>();

  private _activePresetId: string | null = null;
  private _activeTargetId: string | null = null;
  private _activeCameraId: string | null = null;
  private _interpolation: InterpolationState | null = null;

  constructor(config?: Partial<CameraManagerConfig>) {
    const merged: CameraManagerConfig = {
      ...DEFAULT_CAMERA_CONFIG,
      ...config,
    };

    this._defaultConfig = merged;
    this._camera = new THREE.PerspectiveCamera(
      merged.fov,
      merged.aspect ?? 1,
      merged.near,
      merged.far
    );
    this._camera.position.set(merged.position[0], merged.position[1], merged.position[2]);
    this._target = tupleToVector3(merged.target);
    this._camera.lookAt(this._target);

    // Register default target
    this._targets.set("default", {
      id: "default",
      position: this._target.clone(),
    });
    this._activeTargetId = "default";
  }

  // --------------------------------------------------------------------------
  // Camera Access - PerspectiveCamera
  // --------------------------------------------------------------------------

  get camera(): THREE.PerspectiveCamera {
    return this._camera;
  }

  get target(): THREE.Vector3 {
    return this._target.clone();
  }

  getActiveCamera(): THREE.PerspectiveCamera {
    return this._camera;
  }

  // External multi-camera support (kept for compatibility, but primary is perspective)
  register(id: string, camera: THREE.Camera): void {
    this._externalCameras.set(id, camera);
    if (!this._activeCameraId) this._activeCameraId = id;
  }

  unregister(id: string): void {
    this._externalCameras.delete(id);
    if (this._activeCameraId === id) {
      this._activeCameraId = this._externalCameras.keys().next().value ?? null;
    }
  }

  getCamera(id: string): THREE.Camera | undefined {
    return this._externalCameras.get(id);
  }

  // --------------------------------------------------------------------------
  // Presets
  // --------------------------------------------------------------------------

  registerPreset(preset: CameraPreset): void {
    if (!preset?.id) throw new Error("[CameraManager] Preset must have id");
    this._presets.set(preset.id, { ...preset });
  }

  unregisterPreset(id: string): boolean {
    if (this._activePresetId === id) this._activePresetId = null;
    return this._presets.delete(id);
  }

  getPreset(id: string): CameraPreset | undefined {
    const p = this._presets.get(id);
    return p ? { ...p } : undefined;
  }

  hasPreset(id: string): boolean {
    return this._presets.has(id);
  }

  getAllPresets(): CameraPreset[] {
    return Array.from(this._presets.values()).map((p) => ({ ...p }));
  }

  setActivePreset(id: string): void {
    this.setActive(id);
  }

  // Backwards compat: setActive / getActive now operate on presets
  setActive(id: string): void {
    if (!this._presets.has(id) && !this._externalCameras.has(id)) {
      throw new Error(`[CameraManager] Preset/Camera not found: ${id}`);
    }

    const from = this._activePresetId ?? this._activeCameraId;
    if (this._presets.has(id)) {
      this._activePresetId = id;
      // Immediate switch if no transition requested - caller can use transitionToPreset for smooth
      this.applyPresetImmediate(id);
    } else {
      this._activeCameraId = id;
    }

    appEvents.emit("camera:switch", { from: from ?? null, to: id });
  }

  getActive(): string | null {
    return this._activePresetId ?? this._activeCameraId;
  }

  get activePresetId(): string | null {
    return this._activePresetId;
  }

  private applyPresetImmediate(id: string): void {
    const preset = this._presets.get(id);
    if (!preset) return;

    this._camera.position.set(preset.position[0], preset.position[1], preset.position[2]);
    this._target.set(preset.target[0], preset.target[1], preset.target[2]);

    if (preset.fov !== undefined) this._camera.fov = preset.fov;
    if (preset.near !== undefined) this._camera.near = preset.near;
    if (preset.far !== undefined) this._camera.far = preset.far;

    this._camera.lookAt(this._target);
    this._camera.updateProjectionMatrix();
  }

  // --------------------------------------------------------------------------
  // Markers
  // --------------------------------------------------------------------------

  registerMarker(marker: CameraMarker): void {
    if (!marker?.id) throw new Error("[CameraManager] Marker must have id");
    this._markers.set(marker.id, { ...marker });
  }

  unregisterMarker(id: string): boolean {
    return this._markers.delete(id);
  }

  getMarker(id: string): CameraMarker | undefined {
    const m = this._markers.get(id);
    return m ? { ...m } : undefined;
  }

  getAllMarkers(): CameraMarker[] {
    return Array.from(this._markers.values()).map((m) => ({ ...m }));
  }

  hasMarker(id: string): boolean {
    return this._markers.has(id);
  }

  // --------------------------------------------------------------------------
  // Targets
  // --------------------------------------------------------------------------

  registerTarget(id: string, position: Vec3Tuple | THREE.Vector3, meta?: Record<string, unknown>): void {
    const vec =
      position instanceof THREE.Vector3
        ? position.clone()
        : tupleToVector3(position);

    this._targets.set(id, {
      id,
      position: vec,
      meta,
    });
  }

  unregisterTarget(id: string): boolean {
    if (id === "default") return false;
    if (this._activeTargetId === id) {
      this._activeTargetId = "default";
    }
    return this._targets.delete(id);
  }

  getTarget(id: string): CameraTarget | undefined {
    const t = this._targets.get(id);
    if (!t) return undefined;
    return {
      ...t,
      position: t.position.clone(),
    };
  }

  getAllTargets(): CameraTarget[] {
    return Array.from(this._targets.values()).map((t) => ({
      ...t,
      position: t.position.clone(),
    }));
  }

  get activeTargetId(): string | null {
    return this._activeTargetId;
  }

  setTarget(idOrPosition: string | Vec3Tuple | THREE.Vector3): void {
    if (typeof idOrPosition === "string") {
      const target = this._targets.get(idOrPosition);
      if (!target) throw new Error(`[CameraManager] Target not found: ${idOrPosition}`);
      this._target.copy(target.position);
      this._activeTargetId = idOrPosition;
      this._camera.lookAt(this._target);
    } else {
      const vec =
        idOrPosition instanceof THREE.Vector3
          ? idOrPosition
          : tupleToVector3(idOrPosition);
      this._target.copy(vec);
      this._activeTargetId = null;
      this._camera.lookAt(this._target);
    }
  }

  setTargetImmediate(position: Vec3Tuple | THREE.Vector3): void {
    const vec =
      position instanceof THREE.Vector3 ? position.clone() : tupleToVector3(position);
    this._target.copy(vec);
    this._camera.lookAt(this._target);
  }

  // --------------------------------------------------------------------------
  // Position helpers
  // --------------------------------------------------------------------------

  setPositionImmediate(position: Vec3Tuple | THREE.Vector3): void {
    if (position instanceof THREE.Vector3) {
      this._camera.position.copy(position);
    } else {
      this._camera.position.set(position[0], position[1], position[2]);
    }
  }

  // --------------------------------------------------------------------------
  // Smooth Interpolation - No GSAP
  // --------------------------------------------------------------------------

  transitionToPreset(presetId: string, options?: InterpolationOptions): void {
    const preset = this._presets.get(presetId);
    if (!preset) throw new Error(`[CameraManager] Preset not found: ${presetId}`);

    this.transitionTo(preset.position, preset.target, {
      ...options,
      fov: preset.fov,
    });

    const from = this._activePresetId;
    this._activePresetId = presetId;

    // Store preset transition metadata for event
    if (this._interpolation) {
      this._interpolation.fromPreset = from;
      this._interpolation.toPreset = presetId;
    }
  }

  transitionToMarker(markerId: string, options?: InterpolationOptions): void {
    const marker = this._markers.get(markerId);
    if (!marker) throw new Error(`[CameraManager] Marker not found: ${markerId}`);

    this.transitionTo(marker.position, marker.target ?? tupleToVector3(this._defaultConfig.target), {
      ...options,
      fov: marker.fov,
    });
  }

  transitionTo(
    position: Vec3Tuple | THREE.Vector3,
    target: Vec3Tuple | THREE.Vector3,
    options?: InterpolationOptions & { fov?: number }
  ): void {
    const endPos =
      position instanceof THREE.Vector3 ? position.clone() : tupleToVector3(position);
    const endTarget =
      target instanceof THREE.Vector3 ? target.clone() : tupleToVector3(target);

    const startPos = this._camera.position.clone();
    const startTarget = this._target.clone();
    const startFov = this._camera.fov;
    const endFov = options?.fov ?? startFov;

    // If already at destination, early exit
    if (
      startPos.distanceTo(endPos) < 0.0001 &&
      startTarget.distanceTo(endTarget) < 0.0001 &&
      Math.abs(startFov - endFov) < 0.0001
    ) {
      return;
    }

    this._interpolation = {
      startPosition: startPos,
      endPosition: endPos,
      startTarget: startTarget,
      endTarget: endTarget,
      startFov,
      endFov,
      duration: options?.duration ?? 1.0,
      elapsed: 0,
      easing: resolveEasing(options?.easing),
      onComplete: options?.onComplete,
      fromPreset: this._activePresetId,
      toPreset: null,
    };
  }

  transitionToTarget(targetId: string, options?: InterpolationOptions): void {
    const target = this._targets.get(targetId);
    if (!target) throw new Error(`[CameraManager] Target not found: ${targetId}`);
    this.transitionTo(this._camera.position.clone(), target.position.clone(), options);
    this._activeTargetId = targetId;
  }

  stopTransition(): void {
    this._interpolation = null;
  }

  get isInterpolating(): boolean {
    return this._interpolation !== null;
  }

  /**
   * Must be called each frame with delta time (seconds)
   * Typically wired to RenderLoop
   * Returns true if interpolation is active
   */
  update(delta: number): boolean {
    if (!this._interpolation) return false;

    this._interpolation.elapsed += delta;
    const progress = Math.min(this._interpolation.elapsed / this._interpolation.duration, 1);
    const eased = this._interpolation.easing(progress);

    // Interpolate position, target, fov
    this._camera.position.lerpVectors(
      this._interpolation.startPosition,
      this._interpolation.endPosition,
      eased
    );
    this._target.lerpVectors(
      this._interpolation.startTarget,
      this._interpolation.endTarget,
      eased
    );
    this._camera.fov = THREE.MathUtils.lerp(
      this._interpolation.startFov,
      this._interpolation.endFov,
      eased
    );

    this._camera.lookAt(this._target);
    this._camera.updateProjectionMatrix();

    if (progress >= 1) {
      const onComplete = this._interpolation.onComplete;
      const from = this._interpolation.fromPreset;
      const to = this._interpolation.toPreset;

      this._interpolation = null;

      if (from !== to && to !== null) {
        appEvents.emit("camera:switch", { from: from ?? null, to });
      }

      onComplete?.();
      return false;
    }

    return true;
  }

  // --------------------------------------------------------------------------
  // Viewport / Resize
  // --------------------------------------------------------------------------

  resize(width: number, height: number): void;
  resize(width: number, height: number, _pixelRatio: number): void;
  resize(width: number, height: number, _pixelRatio?: number): void {
    this._camera.aspect = width / Math.max(height, 1);
    this._camera.updateProjectionMatrix();

    Array.from(this._externalCameras.values()).forEach((cam) => {
      if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) {
        const persp = cam as THREE.PerspectiveCamera;
        persp.aspect = width / height;
        persp.updateProjectionMatrix();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  dispose(): void {
    this._interpolation = null;
    this._presets.clear();
    this._markers.clear();
    this._targets.clear();
    this._externalCameras.clear();
    this._activePresetId = null;
    this._activeTargetId = null;
    this._activeCameraId = null;
  }
}

export const cameraManager = new CameraManager();
