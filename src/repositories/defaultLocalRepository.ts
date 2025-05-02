import { StateRepository } from "../types";
/**
 * A default implementation of the StateRepository interface that uses `localStorage`
 * to persist form state between page reloads or browser sessions.
 */
export class DefaultLocalRepository implements StateRepository {
    /**
     * Saves form state to localStorage under a key specific to the form ID.
     * @param formId - Unique identifier for the form.
     * @param data - Form data to be saved.
     */
    saveState(formId: string, data: any): void {
        localStorage.setItem(`formState_${formId}`, JSON.stringify(data));
    }
    /**
     * Loads form state from localStorage, if it exists.
     * @param formId - Unique identifier for the form.
     * @returns The parsed form data or null if none is found.
     */
    loadState(formId: string): any {
        const raw = localStorage.getItem(`formState_${formId}`);
        return raw ? JSON.parse(raw) : null;
    }
    /**
     * Clears saved form state from localStorage.
     * @param formId - Unique identifier for the form.
     */
    clearState(formId: string): void {
        localStorage.removeItem(`formState_${formId}`);
    }
}
