import { StateRepository } from "../types";
import { debounce } from "../utils/debounce";
/**
 * A wrapper around a StateRepository implementation that adds convenience methods
 * for saving, loading, and clearing form state, including a debounced save option.
 */
export class StateManager {
    private repository: StateRepository;
    /**
     * Creates a new StateManager instance with the given repository.
     * @param repository - An implementation of the StateRepository interface (e.g., localStorage, sessionStorage).
     */
    constructor(repository: StateRepository) {
        this.repository = repository;
    }
    /**
     * Immediately saves form state using the underlying repository.
     * @param formId - Unique identifier for the form instance.
     * @param data - The form data to persist.
     */
    saveState(formId: string, data: any): void {
        this.repository.saveState(formId, data);
    }
    /**
     * Loads form state from the repository.
     * @param formId - Unique identifier for the form instance.
     * @returns The saved form data, or null if none exists.
     */
    loadState(formId: string): any {
        return this.repository.loadState(formId);
    }
    /**
     * Clears stored form state for the specified form ID.
     * @param formId - Unique identifier for the form instance.
     */
    clearState(formId: string): void {
        this.repository.clearState(formId);
    }
    /**
     * Returns a debounced version of the save function that delays saving state
     * until 300ms passed (without further changes).
     *
     * @param formId - Unique identifier for the form instance.
     * @param data - The form data to be saved (used in the closure).
     * @returns A debounced function that can be called repeatedly with updated data.
     */
    debouncedSave(formId: string, data: any): (data: any) => void {
        return debounce(() => this.saveState(formId, data), 300);
    }
}
