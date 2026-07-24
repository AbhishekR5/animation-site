import type { IController } from "@/experience/interfaces";

/**
 * Abstract base for all controllers - input, animation, interaction
 */
export abstract class BaseController implements IController {
  abstract readonly id: string;
  protected _attached = false;

  abstract attach(): void;
  abstract detach(): void;

  dispose(): void {
    if (this._attached) {
      this.detach();
    }
  }

  get isAttached(): boolean {
    return this._attached;
  }
}
