// src/core/FormLibrary.ts
import { LibraryConfig } from "./config";
import { StateManager } from "./stateManagment/stateManager";
import { DefaultLocalRepository } from "./repositories/defaultLocalRepository";
import { ParsedSchema } from "./types";
import { FormGenerator } from "./core/formGeneration/formGenerator";
import { parseSchema } from "./core/schemaParser/parseSchema";
import {Logger} from "./formProcessing/logger";
export interface FormLibraryStatic {
    new(): never;
    init(config?: LibraryConfig): void;
    config: LibraryConfig;
    stateManager: StateManager;
    parseSchema: typeof parseSchema;
    generateForm(schema: ParsedSchema, formData: Record<string, any>): HTMLElement;
    FormGenerator: typeof FormGenerator;
    DefaultLocalRepository: typeof DefaultLocalRepository;
}
const FormLibraryImpl = class FormLibrary {
    private static _config: LibraryConfig = {};
    private static _stateManager: StateManager;

    static init(config: LibraryConfig = {}) {
        this._config = {
            loggingEnabled: config.loggingEnabled ?? true,
            developerErrorCallback: config.developerErrorCallback,
            stateRepository: config.stateRepository ?? new DefaultLocalRepository()
        };
        this._stateManager = new StateManager(this._config.stateRepository!);
        Logger.configure({
            loggingEnabled: this._config.loggingEnabled,
            developerErrorCallback: this._config.developerErrorCallback
        });
        if (window.location.protocol !== "https:") {
            Logger.logWarning("It is strongly recommended to use HTTPS to securely transmit sensitive data (like passwords).", "FormLibrary");
        }

    }

    static get config(): LibraryConfig {
        return this._config;
    }

    static get stateManager(): StateManager {
        return this._stateManager;
    }

    static parseSchema = parseSchema;

    static generateForm(schema: ParsedSchema, formData: Record<string, any>) {
       // const generator = new FormGenerator(schema, formData);
        const generator = new FormGenerator(schema, formData, {
            loggingEnabled: this._config.loggingEnabled,
            developerErrorCallback: this._config.developerErrorCallback,
            stateManager: this._stateManager
        });

        return generator.generate();
    }
};

(FormLibraryImpl as any).FormGenerator = FormGenerator;
(FormLibraryImpl as any).DefaultLocalRepository = DefaultLocalRepository;
export const FormLibrary = FormLibraryImpl as unknown as FormLibraryStatic;
