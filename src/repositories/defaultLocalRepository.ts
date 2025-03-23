import { StateRepository } from "../types";

export class DefaultLocalRepository implements StateRepository {
    saveState(formId: string, data: any): void {
        localStorage.setItem(`formState_${formId}`, JSON.stringify(data));
    }

    loadState(formId: string): any {
        const raw = localStorage.getItem(`formState_${formId}`);
        return raw ? JSON.parse(raw) : null;
    }

    clearState(formId: string): void {
        localStorage.removeItem(`formState_${formId}`);
    }
}
