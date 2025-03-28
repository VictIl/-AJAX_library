// src/core/FormLibrary.ts
import { LibraryConfig } from "./config";
import { StateManager } from "./stateManagment/stateManager";
import { DefaultLocalRepository } from "./repositories/defaultLocalRepository";

export class FormLibrary {
    private static _config: LibraryConfig = {};
    private static _stateManager: StateManager;

    static init(config: LibraryConfig = {}) {
        this._config = {
            loggingEnabled: config.loggingEnabled ?? true,
            developerErrorCallback: config.developerErrorCallback,
            stateRepository: config.stateRepository ?? new DefaultLocalRepository()
        };

        this._stateManager = new StateManager(this._config.stateRepository!);
    }

    static get config(): LibraryConfig {
        return this._config;
    }

    static get stateManager(): StateManager {
        return this._stateManager;
    }
}
