import type * as THREE from "three";

export type Viewport = {
  width: number;
  height: number;
  pixelRatio: number;
  aspect: number;
};

export type RenderConfig = {
  antialias: boolean;
  alpha: boolean;
  powerPreference: "high-performance" | "low-power" | "default";
  stencil: boolean;
  depth: boolean;
};

export type CameraConfig = {
  fov: number;
  near: number;
  far: number;
  position: THREE.Vector3Tuple;
};

export type ExperienceConfig = {
  dpr: [number, number];
  render: RenderConfig;
  camera: CameraConfig;
};

export type LoopCallback = (props: { delta: number; elapsed: number; time: number }) => void;

export type Cleanup = () => void;

export type Nullable<T> = T | null;

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
