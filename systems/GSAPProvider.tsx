"use client";

import { PropsWithChildren, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { GSAP_CONFIG } from "@/experience/core/Config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function GSAPProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    gsap.defaults(GSAP_CONFIG.defaults);
    return () => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
      gsap.globalTimeline.clear();
    };
  }, []);

  return <>{children}</>;
}
