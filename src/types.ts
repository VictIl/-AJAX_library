/**
 * Types and interfaces used throughout the dynamic form generation library.
 * Defines schema structure, form options, validation models, and developer configuration interfaces.
 */
export interface ValidationRule {
    rule: string;
    value?: any;
}
export interface FieldTrigger {
    value: any | any[];
    showFields?: string[];
    hideFields?: string[];
}
export interface FieldDefinition {
    id: string;
    label?: string;
    type: string;
    placeholder?: string;
    accept?: string; // Allowed file types (for images)
    options?: string[];
    value?: any;
    note?: string;
    notePosition?: "above" | "help-icon";
    validations?: ValidationRule[];
    triggers?: FieldTrigger[]; //'value->fields that should be shown/hidden' correspondence
    dependsOn?: string;
    dataEndpoint?: string;
    asyncValidationEndpoint?: string;
}

export interface LayoutBlock {
    type: "section";
    title?: string;
    description?:string;
    columns: {
        fields: string[];
    }[];
}
export interface FormContext {
    formId: string;
    correlationId: string;
    formEl: HTMLFormElement;
}

export interface FormOptions {
    submitUrl?: string;
    useSteps?: boolean;
    showProgressBar?: boolean;
    template?: string;
    buttonLabels?: {
        next?: string;
        previous?: string;
        submit?:string;
    };
    clearOnSubmit?: boolean;
    messageOnSubmit?:string;
}

export interface ParsedSchema {
    formId: string;
    fields: FieldDefinition[];
    layout?: LayoutBlock[];
    formOptions?: FormOptions;
}
export interface ValidationResult {
    valid: boolean;
    errorMessage?: string;
}
export interface StateRepository {
    saveState(formId: string, data: any): void;
    loadState(formId: string): any;
    clearState(formId: string): void;
}
export interface LibraryConfig {
    loggingEnabled?: boolean;
    developerErrorCallback?: (error: Error) => void;
    stateRepository?: StateRepository;
    forwardWarningsAsErrors?: boolean;
}
export interface LoggerConfig {
    loggingEnabled?: boolean;
    developerErrorCallback?: (error: Error) => void;
    forwardWarningsAsErrors?: boolean;
}