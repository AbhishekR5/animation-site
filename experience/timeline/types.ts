/**
 * Timeline system types - architecture only
 * No animations, No GSAP, No visuals
 */

export type Progress = number; // 0..1 normalized

export type Chapter = {
  id: string;
  label?: string;
  /** Normalized start progress [0..1] */
  start: number;
  /** Normalized end progress [0..1], must be >= start */
  end: number;
  meta?: Record<string, unknown>;
};

export type Marker = {
  id: string;
  label?: string;
  /** Normalized progress [0..1] where marker fires */
  progress: number;
  /** Optional chapter association */
  chapterId?: string;
  meta?: Record<string, unknown>;
};

export type TimelineCallback = (ctx: TimelineContext) => void;

export type TimelineContext = {
  progress: number;
  previousProgress: number;
  delta: number;
  time: number;
  chapter?: Chapter;
  marker?: Marker;
};

export type ChapterEventType = "enter" | "exit";
export type TimelineEventType =
  | "progress"
  | "chapter:enter"
  | "chapter:exit"
  | "marker:hit"
  | "complete";

export type TimelineEventPayload = {
  type: TimelineEventType;
  progress: number;
  previousProgress: number;
  chapter?: Chapter;
  marker?: Marker;
};

export type ProgressOptions = {
  emitEvents?: boolean;
  force?: boolean;
};

export type ChapterCallback = (chapter: Chapter, ctx: TimelineContext) => void;
export type MarkerCallback = (marker: Marker, ctx: TimelineContext) => void;
export type ProgressCallback = (progress: number, previous: number, ctx: TimelineContext) => void;
