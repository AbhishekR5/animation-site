export * from "./EventEmitter";
export * from "./EventBus";
export * from "./events";

import { EventEmitter } from "./EventEmitter";
import { EventBus } from "./EventBus";
import type { AppEventMap } from "./events";

// Legacy emitter (kept for compatibility)
export const appEvents = new EventEmitter<AppEventMap>();

// New canonical typed EventBus
export const eventBus = new EventBus<AppEventMap>();
