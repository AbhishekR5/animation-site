"use client";

import { PropsWithChildren, useEffect } from "react";
import { Canvas } from "@/experience/renderer";
import { useExperience } from "@/experience/hooks/useExperience";
import { useExperienceStore } from "@/experience/core/Store";

/**
 * Root Experience component - foundation shell
 * Does NOT render any scenes / objects.
 * Provides lifecycle and store wiring for future feature modules.
 */

type Props = PropsWithChildren<{
  canvasProps?: React.ComponentProps<typeof Canvas>;
  suspended?: boolean;
}>;

export function Experience({ children, canvasProps, suspended = false }: Props) {
  const { isReady } = useExperience();
  const setSuspended = useExperienceStore((s) => s.setSuspended);

  useEffect(() => {
    setSuspended(suspended);
  }, [suspended, setSuspended]);

  return (
    <>
      <Canvas {...canvasProps}>
        {/* Feature modules will inject via children - no default scene */}
        {isReady ? children : null}
      </Canvas>
    </>
  );
}
