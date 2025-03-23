// src/types.ts

export interface ValidationRule {
    rule: string;
    value?: any;
}

export interface ConditionalTrigger {
    fieldId: string;
    value: any;
    showFields?: string[];
    hideFields?: string[];
}

export interface FieldDefinition {
    isVisible?: boolean;
    id: string;
    label?: string;
    type: string;
    options?: string[];
    value?: any;
    validations?: ValidationRule[];
    conditionalTriggers?: ConditionalTrigger[];
    accept?: string; // Allowed file types (for images)
    asyncValidationEndpoint?: string;
}

export interface LayoutBlock {
    type: "section";
    title?: string;
    columns: {
        fields: string[];
    }[];
}

export interface ParsedSchema {
    formId: string;
    fields: FieldDefinition[];
    layout?: LayoutBlock[];
    conditionalFields?: {
        [condition: string]: ConditionalTrigger[];
    };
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
