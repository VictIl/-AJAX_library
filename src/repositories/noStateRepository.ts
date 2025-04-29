import { StateRepository } from "../types";

export class NoStateRepository implements StateRepository {
    saveState(_: string, __: any): void {}
    loadState(_: string): any { return null; }
    clearState(_: string): void {}
}
