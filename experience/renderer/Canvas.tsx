"use client";

import { Canvas as R3FCanvas } from "@react-three/fiber";
import type { PropsWithChildren } from "react";
import { defaultExperienceConfig } from "@/experience/core/Config";
import type { Props as R3FProps } from "@react-three/fiber";

type Props = PropsWithChildren<{
  className?: string;
  dpr?: R3FProps["dpr"];
  frameloop?: R3FProps["frameloop"];
  gl?: R3FProps["gl"];
  camera?: R3FProps["camera"];
  shadows?: boolean;
}>;

/**
 * Production Canvas wrapper - no scenes, only foundation config
 * Scenes are injected via children by feature layers.
 */
export function Canvas({
  children,
  className,
  dpr = defaultExperienceConfig.dpr,
  frameloop = "always",
  shadows = false,
  gl,
  camera,
}: Props) {
  return (
    <div className={className ?? "fixed inset-0 h-screen w-screen"}>
      <R3FCanvas
        dpr={dpr}
        frameloop={frameloop}
        shadows={shadows}
        gl={{
          antialias: defaultExperienceConfig.render.antialias,
          alpha: defaultExperienceConfig.render.alpha,
          powerPreference: defaultExperienceConfig.render.powerPreference,
          stencil: defaultExperienceConfig.render.stencil,
          depth: defaultExperienceConfig.render.depth,
          ...(gl as object),
        }}
        camera={{
          fov: defaultExperienceConfig.camera.fov,
          near: defaultExperienceConfig.camera.near,
          far: defaultExperienceConfig.camera.far,
          position: defaultExperienceConfig.camera.position,
          ...(camera as object),
        }}
      >
        {children}
      </R3FCanvas>
    </div>
  );
}
