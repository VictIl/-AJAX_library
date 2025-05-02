import { StateRepository } from "../types";
/**
 * An implementation of the StateRepository interface using `sessionStorage`.
 * Persists form state within the current browser session only.
 */
export class SessionStorageRepository implements StateRepository {
    /**
     * Saves form state to sessionStorage using the form ID as a key.
     * @param formId - Unique identifier for the form.
     * @param data - Form data to be saved.
     */
    saveState(formId: string, data: any): void {
        sessionStorage.setItem(`formState_${formId}`, JSON.stringify(data));
    }
    /**
     * Loads form state from sessionStorage, if it exists.
     * @param formId - Unique identifier for the form.
     * @returns The parsed form data or null if none is found.
     */
    loadState(formId: string): any {
        const raw = sessionStorage.getItem(`formState_${formId}`);
        return raw ? JSON.parse(raw) : null;
    }
    /**
     * Clears saved form state from sessionStorage.
     * @param formId - Unique identifier for the form.
     */
    clearState(formId: string): void {
        sessionStorage.removeItem(`formState_${formId}`);
    }
}