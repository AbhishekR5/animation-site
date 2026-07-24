import { Registry } from "@/experience/registry";
import type { IController } from "@/experience/interfaces";

export class ControllerRegistry extends Registry<IController> {
  constructor() {
    super("ControllerRegistry");
  }

  attachAll(): void {
    Array.from(this.values()).forEach((controller) => {
      controller.attach();
    });
  }

  detachAll(): void {
    Array.from(this.values()).forEach((controller) => {
      controller.detach();
    });
  }

  disposeAll(): void {
    Array.from(this.values()).forEach((controller) => {
      controller.dispose();
    });
    this.clear();
  }
}
