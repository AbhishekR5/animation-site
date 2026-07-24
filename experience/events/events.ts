import type { Viewport } from "@/experience/types";

export type AppEventMap = {
  "viewport:change": Viewport;
  "engine:ready": void;
  "engine:dispose": void;
  "scroll:progress": number;
  "camera:switch": { from: string | null; to: string };
  "timeline:complete": { id: string };
  "manager:error": { id: string; error: Error };
};

export type ExperienceEventMap = AppEventMap;
