import { StateRepository } from "../types";
/**
 * A no-op implementation of the StateRepository interface.
 * This can be used when no persistence is desired (e.g., in ephemeral forms or testing).
 */
export class NoStateRepository implements StateRepository {
    saveState(_: string, __: any): void {}
    loadState(_: string): any { return null; }
    clearState(_: string): void {}
}
