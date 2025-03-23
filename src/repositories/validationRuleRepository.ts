// repositories/validationRuleRepository.ts

import {FieldDefinition, ValidationResult} from "../types";

type ValidationRuleFunction = (value: any, params?: any, field?: FieldDefinition) => ValidationResult;


const validationRulesRegistry: { [ruleName: string]: ValidationRuleFunction } = {};

export function registerValidationRule(ruleName: string, ruleFn: ValidationRuleFunction): void {
    validationRulesRegistry[ruleName] = ruleFn;
}

export function getValidationRule(ruleName: string): ValidationRuleFunction | undefined {
    return validationRulesRegistry[ruleName];
}

registerValidationRule("regex", (value: any, params: { pattern: string }): ValidationResult => {
    if (typeof value !== "string") return { valid: false, errorMessage: "Value must be a string" };

    const isValid = new RegExp(params.pattern).test(value);
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : `Does not match pattern: ${params.pattern}`,
    };
});

registerValidationRule("email", (value: any): ValidationResult => {
    if (typeof value !== "string") {
        return { valid: false, errorMessage: "Email must be a string." };
    }

    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : "Invalid email address.",
    };
});
registerValidationRule("required", (value: any): ValidationResult => {
    const isValid = typeof value === "string" && value.trim().length > 0;
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : "This field is required.",
    };
});

//QUESTIONABLE
registerValidationRule("fileType", (value: any, params: undefined, field?: FieldDefinition): ValidationResult => {
    if (!field || !field.id) {
        return { valid: false, errorMessage: "File field is not defined." };
    }

    const fileInput = document.getElementById(field.id) as HTMLInputElement | null;
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        return { valid: false, errorMessage: "No file selected." };
    }

    const allowedTypes = field.accept?.split(", ") || [];
    const isValid = Array.from(fileInput.files).every(file => allowedTypes.includes(file.type));

    return {
        valid: isValid,
        errorMessage: isValid ? undefined : `Invalid file type. Allowed: ${allowedTypes.join(", ")}.`,
    };
});


registerValidationRule("minLength", (value: any, params: { length: number; message?: string }): ValidationResult => {
    if (typeof value !== "string") return { valid: false, errorMessage: "Value must be a string" };

    const isValid = value.length >= params.length;
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : params.message || `Must be at least ${params.length} characters long.`,
    };
});

export function modifyValidationRule(ruleName: string, newRuleFn: ValidationRuleFunction): boolean {
    if (validationRulesRegistry[ruleName]) {
        validationRulesRegistry[ruleName] = newRuleFn;
        return true; // Modification successful
    } else {
        console.warn(`Cannot modify '${ruleName}' because it is not registered.`);
        return false; // Rule does not exist
    }
}
