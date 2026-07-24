"use client";

import { useEffect, useRef, PropsWithChildren } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LENIS_CONFIG } from "@/experience/core/Config";
import { useIsomorphicLayoutEffect } from "@/experience/hooks/useIsomorphicLayoutEffect";
import { useAppStore } from "@/experience/core/Store";
import { appEvents } from "@/experience/events";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function LenisProvider({ children }: PropsWithChildren) {
  const lenisRef = useRef<Lenis | null>(null);
  const enabled = useAppStore((s) => s.lenisEnabled);

  useIsomorphicLayoutEffect(() => {
    const lenis = new Lenis(LENIS_CONFIG as never);

    lenisRef.current = lenis;

    lenis.on("scroll", () => {
      ScrollTrigger.update();
      const progress = lenis.progress;
      useAppStore.getState().setScrollProgress(progress);
      appEvents.emit("scroll:progress", progress);
    });

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.destroy();
      lenisRef.current = null;
      gsap.ticker.remove((time) => {
        lenis.raf(time * 1000);
      });
    };
  }, []);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (enabled) {
      lenisRef.current.start();
    } else {
      lenisRef.current.stop();
    }
  }, [enabled]);

  return <>{children}</>;
}
