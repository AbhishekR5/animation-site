"use client";

import { Registry } from "@/experience/registry";
import type { IManager } from "@/experience/interfaces";

export class ManagerRegistry extends Registry<IManager> {
  constructor() {
    super("ManagerRegistry");
  }

  initAll(): Promise<void>[] {
    const tasks: Promise<void>[] = [];
    Array.from(this.values()).forEach((manager) => {
      if (manager.init) {
        const result = manager.init();
        if (result instanceof Promise) tasks.push(result);
      }
    });
    return tasks;
  }

  resizeAll(width: number, height: number, pixelRatio: number): void {
    Array.from(this.values()).forEach((manager) => {
      manager.resize?.(width, height, pixelRatio);
    });
  }

  disposeAll(): void {
    Array.from(this.values()).forEach((manager) => {
      manager.dispose();
    });
    this.clear();
  }
}
