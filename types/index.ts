export type { Viewport, RenderConfig, ExperienceConfig } from "@/experience/types";

export type WithClassName = {
  className?: string;
};

export type PropsWithClassName<T = unknown> = T & WithClassName;
