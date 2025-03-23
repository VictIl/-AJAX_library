import { StateRepository } from "../types";

export class SessionStorageRepository implements StateRepository {
    saveState(formId: string, data: any): void {
        sessionStorage.setItem(`formState_${formId}`, JSON.stringify(data));
    }

    loadState(formId: string): any {
        const raw = sessionStorage.getItem(`formState_${formId}`);
        return raw ? JSON.parse(raw) : null;
    }

    clearState(formId: string): void {
        sessionStorage.removeItem(`formState_${formId}`);
    }
}