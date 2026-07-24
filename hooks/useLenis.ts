"use client";

import { useEffect } from "react";
import { appEvents } from "@/experience/events";

export function useLenisScroll(callback: (progress: number) => void): void {
  useEffect(() => {
    return appEvents.on("scroll:progress", callback);
  }, [callback]);
}
