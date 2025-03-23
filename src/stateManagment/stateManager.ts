import { StateRepository } from "../types";
import { debounce } from "../utils/debounce";

export class StateManager {
    private repository: StateRepository;

    constructor(repository: StateRepository) {
        this.repository = repository;
    }

    saveState(formId: string, data: any): void {
        this.repository.saveState(formId, data);
    }

    loadState(formId: string): any {
        return this.repository.loadState(formId);
    }

    clearState(formId: string): void {
        this.repository.clearState(formId);
    }

    debouncedSave(formId: string, data: any): (data: any) => void {
        return debounce(() => this.saveState(formId, data), 300);
    }
}
