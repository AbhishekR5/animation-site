"use client";

import type { IManager } from "@/experience/interfaces";
import { appEvents } from "@/experience/events";
import type {
  Chapter,
  Marker,
  Progress,
  TimelineCallback,
  TimelineContext,
  TimelineEventType,
  TimelineEventPayload,
  ProgressOptions,
  ChapterCallback,
  MarkerCallback,
  ProgressCallback,
} from "./types";

/**
 * TimelineManager - Single Responsibility: timeline state, chapters, markers, progress, events, callbacks
 * No animations, No GSAP, No visuals - pure progression architecture
 */

type CallbackSet = {
  progress: Set<ProgressCallback>;
  chapterEnter: Map<string, Set<ChapterCallback>>; // chapterId or * for all
  chapterExit: Map<string, Set<ChapterCallback>>;
  markerHit: Map<string, Set<MarkerCallback>>;
  any: Set<TimelineCallback>;
};

export class TimelineManager implements IManager {
  readonly id = "timeline";
  readonly enabled = true;

  // Core state
  private _progress: Progress = 0;
  private _previousProgress: Progress = 0;
  private _time = 0;

  // Registries
  private readonly _chapters = new Map<string, Chapter>();
  private readonly _markers = new Map<string, Marker>();

  // Active tracking
  private readonly _activeChapters = new Set<string>();

  // Callbacks
  private readonly _callbacks: CallbackSet = {
    progress: new Set(),
    chapterEnter: new Map(),
    chapterExit: new Map(),
    markerHit: new Map(),
    any: new Set(),
  };

  // Internal event emitter for this manager (lightweight) plus global appEvents bridge
  private readonly _eventListeners = new Map<TimelineEventType, Set<TimelineCallback>>();

  // --------------------------------------------------------------------------
  // Chapters
  // --------------------------------------------------------------------------

  registerChapter(chapter: Chapter): void {
    if (!chapter?.id) throw new Error("[TimelineManager] Chapter must have id");
    if (chapter.start < 0 || chapter.start > 1 || chapter.end < 0 || chapter.end > 1) {
      throw new Error(`[TimelineManager] Chapter progress must be in [0..1]: ${chapter.id}`);
    }
    if (chapter.end < chapter.start) {
      throw new Error(`[TimelineManager] Chapter end < start: ${chapter.id}`);
    }
    this._chapters.set(chapter.id, { ...chapter });
    this.syncActiveChapters(this._progress, true);
  }

  registerChapters(chapters: Chapter[]): void {
    chapters.forEach((c) => this.registerChapter(c));
  }

  unregisterChapter(id: string): boolean {
    const existed = this._chapters.delete(id);
    this._activeChapters.delete(id);
    this._callbacks.chapterEnter.delete(id);
    this._callbacks.chapterExit.delete(id);
    return existed;
  }

  getChapter(id: string): Chapter | undefined {
    const c = this._chapters.get(id);
    return c ? { ...c } : undefined;
  }

  getAllChapters(): Chapter[] {
    return Array.from(this._chapters.values())
      .map((c) => ({ ...c }))
      .sort((a, b) => a.start - b.start);
  }

  hasChapter(id: string): boolean {
    return this._chapters.has(id);
  }

  getActiveChapters(): Chapter[] {
    return Array.from(this._activeChapters.values())
      .map((id) => this._chapters.get(id))
      .filter((c): c is Chapter => !!c)
      .map((c) => ({ ...c }));
  }

  isChapterActive(id: string): boolean {
    return this._activeChapters.has(id);
  }

  // --------------------------------------------------------------------------
  // Markers
  // --------------------------------------------------------------------------

  registerMarker(marker: Marker): void {
    if (!marker?.id) throw new Error("[TimelineManager] Marker must have id");
    if (marker.progress < 0 || marker.progress > 1) {
      throw new Error(`[TimelineManager] Marker progress must be in [0..1]: ${marker.id}`);
    }
    this._markers.set(marker.id, { ...marker });
    // Markers sorted by progress for hit detection
  }

  registerMarkers(markers: Marker[]): void {
    markers.forEach((m) => this.registerMarker(m));
  }

  unregisterMarker(id: string): boolean {
    this._callbacks.markerHit.delete(id);
    return this._markers.delete(id);
  }

  getMarker(id: string): Marker | undefined {
    const m = this._markers.get(id);
    return m ? { ...m } : undefined;
  }

  getAllMarkers(): Marker[] {
    return Array.from(this._markers.values())
      .map((m) => ({ ...m }))
      .sort((a, b) => a.progress - b.progress);
  }

  hasMarker(id: string): boolean {
    return this._markers.has(id);
  }

  getMarkersForChapter(chapterId: string): Marker[] {
    return this.getAllMarkers().filter((m) => m.chapterId === chapterId);
  }

  // --------------------------------------------------------------------------
  // Progress
  // --------------------------------------------------------------------------

  getProgress(): Progress {
    return this._progress;
  }

  getPreviousProgress(): Progress {
    return this._previousProgress;
  }

  getTime(): number {
    return this._time;
  }

  /**
   * Set progress normalized [0..1], detects chapter enter/exit and marker hits
   */
  setProgress(progress: number, options?: ProgressOptions): void {
    const emitEvents = options?.emitEvents ?? true;
    const force = options?.force ?? false;

    const clamped = Math.min(1, Math.max(0, progress));

    if (!force && clamped === this._progress) return;

    const previous = this._progress;
    this._previousProgress = previous;
    this._progress = clamped;

    if (emitEvents) {
      this.handleProgressChange(previous, clamped);
    }
  }

  /**
   * Advance time and progress - called by RenderLoop if desired
   * No animation, just delta accumulation
   */
  update(delta: number, _elapsed?: number, time?: number): void {
    if (typeof time === "number") this._time = time;
    else this._time += delta;
    // Progress is not auto-advanced unless caller wants; this method is for interface compliance
    // Consumers should call setProgress() externally based on scroll, time, etc.
  }

  // --------------------------------------------------------------------------
  // Progress change handling - core logic for chapters, markers, events, callbacks
  // --------------------------------------------------------------------------

  private handleProgressChange(previous: number, current: number): void {
    const delta = current - previous;
    const forward = delta >= 0;

    // 1. Markers hit detection - find markers crossed between previous and current
    const markers = this.getAllMarkers();
    const hitMarkers: Marker[] = [];

    markers.forEach((marker) => {
      const p = marker.progress;
      if (forward) {
        if (p > previous && p <= current) hitMarkers.push(marker);
      } else {
        if (p <= previous && p > current) hitMarkers.push(marker);
      }
    });

    // Sort hit markers by progression direction
    hitMarkers.sort((a, b) => (forward ? a.progress - b.progress : b.progress - a.progress));

    // 2. Chapter enter/exit detection
    const prevActive = new Set(this._activeChapters);
    const nextActive = new Set<string>();

    Array.from(this._chapters.values()).forEach((chapter) => {
      if (current >= chapter.start && current <= chapter.end) {
        nextActive.add(chapter.id);
      }
    });

    const entered: Chapter[] = [];
    const exited: Chapter[] = [];

    nextActive.forEach((id) => {
      if (!prevActive.has(id)) {
        const ch = this._chapters.get(id);
        if (ch) entered.push(ch);
      }
    });

    prevActive.forEach((id) => {
      if (!nextActive.has(id)) {
        const ch = this._chapters.get(id);
        if (ch) exited.push(ch);
      }
    });

    // Update active set
    this._activeChapters.clear();
    nextActive.forEach((id) => this._activeChapters.add(id));

    // 3. Build context
    const baseCtx: TimelineContext = {
      progress: current,
      previousProgress: previous,
      delta,
      time: this._time,
    };

    // 4. Emit events and callbacks in order: exit -> enter -> marker -> progress

    // Chapter exit
    exited.forEach((chapter) => {
      const ctx: TimelineContext = { ...baseCtx, chapter };
      this.emit("chapter:exit", { type: "chapter:exit", progress: current, previousProgress: previous, chapter });
      this.invokeChapterCallbacks("exit", chapter.id, chapter, ctx);
      this.invokeChapterCallbacks("exit", "*", chapter, ctx);
    });

    // Chapter enter
    entered.forEach((chapter) => {
      const ctx: TimelineContext = { ...baseCtx, chapter };
      this.emit("chapter:enter", { type: "chapter:enter", progress: current, previousProgress: previous, chapter });
      this.invokeChapterCallbacks("enter", chapter.id, chapter, ctx);
      this.invokeChapterCallbacks("enter", "*", chapter, ctx);
    });

    // Marker hits
    hitMarkers.forEach((marker) => {
      const ctx: TimelineContext = { ...baseCtx, marker };
      this.emit("marker:hit", { type: "marker:hit", progress: current, previousProgress: previous, marker });
      this.invokeMarkerCallbacks(marker.id, marker, ctx);
      this.invokeMarkerCallbacks("*", marker, ctx);
    });

    // Progress
    {
      const ctx: TimelineContext = { ...baseCtx };
      this.emit("progress", { type: "progress", progress: current, previousProgress: previous });
      Array.from(this._callbacks.progress).forEach((cb) => {
        try {
          cb(current, previous, ctx);
        } catch (err) {
          console.error("[TimelineManager] progress callback error:", err);
        }
      });
    }

    // Complete
    if (current >= 1 && previous < 1) {
      this.emit("complete", { type: "complete", progress: current, previousProgress: previous });
      appEvents.emit("timeline:complete" as never, { id: "default" } as never);
    }

    // Any
    {
      const ctx: TimelineContext = { ...baseCtx };
      Array.from(this._callbacks.any).forEach((cb) => {
        try {
          cb(ctx);
        } catch (err) {
          console.error("[TimelineManager] any callback error:", err);
        }
      });
    }
  }

  private syncActiveChapters(progress: number, _silent: boolean): void {
    this._activeChapters.clear();
    Array.from(this._chapters.values()).forEach((chapter) => {
      if (progress >= chapter.start && progress <= chapter.end) {
        this._activeChapters.add(chapter.id);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Events - lightweight internal + bridge to appEvents
  // --------------------------------------------------------------------------

  on(event: TimelineEventType, callback: TimelineCallback): () => void {
    if (!this._eventListeners.has(event)) {
      this._eventListeners.set(event, new Set());
    }
    const set = this._eventListeners.get(event)!;
    set.add(callback);
    return () => {
      set.delete(callback);
      if (set.size === 0) this._eventListeners.delete(event);
    };
  }

  off(event: TimelineEventType, callback: TimelineCallback): void {
    this._eventListeners.get(event)?.delete(callback);
  }

  private emit(type: TimelineEventType, payload: TimelineEventPayload): void {
    const listeners = this._eventListeners.get(type);
    if (listeners) {
      Array.from(listeners).forEach((cb) => {
        try {
          cb(payload as unknown as TimelineContext);
        } catch (err) {
          console.error(`[TimelineManager] event ${type} error:`, err);
        }
      });
    }

    // Bridge to global appEvents for cross-system observability (no GSAP)
    switch (type) {
      case "progress":
        appEvents.emit("scroll:progress" as never, payload.progress as never);
        break;
      default:
        break;
    }
  }

  // --------------------------------------------------------------------------
  // Callbacks API
  // --------------------------------------------------------------------------

  onProgress(callback: ProgressCallback): () => void {
    this._callbacks.progress.add(callback);
    return () => this._callbacks.progress.delete(callback);
  }

  onChapterEnter(chapterId: string | "*", callback: ChapterCallback): () => void {
    if (!this._callbacks.chapterEnter.has(chapterId)) {
      this._callbacks.chapterEnter.set(chapterId, new Set());
    }
    const set = this._callbacks.chapterEnter.get(chapterId)!;
    set.add(callback);
    return () => set.delete(callback);
  }

  onChapterExit(chapterId: string | "*", callback: ChapterCallback): () => void {
    if (!this._callbacks.chapterExit.has(chapterId)) {
      this._callbacks.chapterExit.set(chapterId, new Set());
    }
    const set = this._callbacks.chapterExit.get(chapterId)!;
    set.add(callback);
    return () => set.delete(callback);
  }

  onMarkerHit(markerId: string | "*", callback: MarkerCallback): () => void {
    if (!this._callbacks.markerHit.has(markerId)) {
      this._callbacks.markerHit.set(markerId, new Set());
    }
    const set = this._callbacks.markerHit.get(markerId)!;
    set.add(callback);
    return () => set.delete(callback);
  }

  onAny(callback: TimelineCallback): () => void {
    this._callbacks.any.add(callback);
    return () => this._callbacks.any.delete(callback);
  }

  private invokeChapterCallbacks(
    type: "enter" | "exit",
    id: string,
    chapter: Chapter,
    ctx: TimelineContext
  ): void {
    const map = type === "enter" ? this._callbacks.chapterEnter : this._callbacks.chapterExit;
    const set = map.get(id);
    if (!set) return;
    Array.from(set).forEach((cb) => {
      try {
        cb(chapter, ctx);
      } catch (err) {
        console.error(`[TimelineManager] chapter ${type} callback error for ${id}:`, err);
      }
    });
  }

  private invokeMarkerCallbacks(id: string, marker: Marker, ctx: TimelineContext): void {
    const set = this._callbacks.markerHit.get(id);
    if (!set) return;
    Array.from(set).forEach((cb) => {
      try {
        cb(marker, ctx);
      } catch (err) {
        console.error(`[TimelineManager] marker callback error for ${id}:`, err);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Lifecycle - IManager
  // --------------------------------------------------------------------------

  init(): void {
    // No-op, purely architectural - progress starts at 0
    this.syncActiveChapters(this._progress, true);
  }

  dispose(): void {
    this._chapters.clear();
    this._markers.clear();
    this._activeChapters.clear();
    this._eventListeners.clear();
    this._callbacks.progress.clear();
    this._callbacks.chapterEnter.clear();
    this._callbacks.chapterExit.clear();
    this._callbacks.markerHit.clear();
    this._callbacks.any.clear();
    this._progress = 0;
    this._previousProgress = 0;
    this._time = 0;
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  get size(): number {
    return this._chapters.size + this._markers.size;
  }

  get chapterCount(): number {
    return this._chapters.size;
  }

  get markerCount(): number {
    return this._markers.size;
  }

  reset(): void {
    this.setProgress(0, { force: true });
    this._activeChapters.clear();
    this.syncActiveChapters(0, true);
  }
}

export const timelineManager = new TimelineManager();
