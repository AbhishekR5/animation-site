"use client";

import { useEffect, useRef } from "react";
import { globalLoop } from "@/experience/core/Loop";
import type { LoopCallback } from "@/experience/types";

export function useRaf(callback: LoopCallback, priority = 0, enabled = true): void {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!enabled) return;

    const unsub = globalLoop.subscribe((props) => {
      callbackRef.current(props);
    }, priority);

    // Ensure loop is running when hook mounts
    if (!globalLoop.running) {
      globalLoop.start();
    }

    return () => {
      unsub();
    };
  }, [priority, enabled]);
}
