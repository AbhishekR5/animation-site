import type * as THREE from "three";

export type Vec3Tuple = [number, number, number];

export type CameraPreset = {
  id: string;
  name?: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov?: number;
  near?: number;
  far?: number;
  meta?: Record<string, unknown>;
};

export type CameraMarker = {
  id: string;
  label?: string;
  position: Vec3Tuple;
  target?: Vec3Tuple;
  fov?: number;
  meta?: Record<string, unknown>;
};

export type CameraTarget = {
  id: string;
  position: THREE.Vector3;
  meta?: Record<string, unknown>;
};

export type EasingType =
  | "linear"
  | "easeInQuad"
  | "easeOutQuad"
  | "easeInOutQuad"
  | "easeInCubic"
  | "easeOutCubic"
  | "easeInOutCubic"
  | "easeInOutSine";

export type EasingFunction = (t: number) => number;

export type InterpolationOptions = {
  duration?: number; // seconds, default 1.0
  easing?: EasingType | EasingFunction;
  onComplete?: () => void;
};

export type CameraManagerConfig = {
  fov: number;
  near: number;
  far: number;
  position: Vec3Tuple;
  target: Vec3Tuple;
  aspect?: number;
};

export const DEFAULT_CAMERA_CONFIG: CameraManagerConfig = {
  fov: 45,
  near: 0.1,
  far: 100,
  position: [0, 0, 5],
  target: [0, 0, 0],
};
