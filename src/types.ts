// src/types.ts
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
    isVisible?: boolean;
    id: string;
    label?: string;
    type: string;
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
    columns: {
        fields: string[];
    }[];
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
    //saveFileInputs?: boolean; //seems not used???
    clearOnSubmit?: boolean;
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