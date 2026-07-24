"use client";

import { useEffect, useState } from "react";
import { getEngine } from "@/experience/core/Engine";
import { appEvents } from "@/experience/events";
import type { Viewport } from "@/experience/types";
import { useExperienceStore } from "@/experience/core/Store";

export function useExperience() {
  const [isReady, setIsReady] = useState(false);
  const viewport = useExperienceStore((s) => s.viewport);

  useEffect(() => {
    const engine = getEngine();

    if (!engine.isInitialized) {
      engine
        .init()
        .then(() => {
          setIsReady(true);
          appEvents.emit("engine:ready", undefined as never);
        })
        .catch((err) => {
          console.error("[useExperience] init failed", err);
        });
    } else {
      setIsReady(true);
    }

    const onViewport = (vp: Viewport) => {
      useExperienceStore.getState().setViewport(vp);
    };

    const off = appEvents.on("viewport:change", onViewport);

    return () => {
      off();
    };
  }, []);

  return {
    isReady,
    viewport,
    engine: getEngine(),
  };
}
