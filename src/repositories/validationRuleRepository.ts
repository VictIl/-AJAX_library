// repositories/validationRuleRepository.ts

import {FieldDefinition, ValidationResult} from "../types";

type ValidationRuleFunction = (value: any, params?: any, field?: FieldDefinition) => ValidationResult;


const validationRulesRegistry: { [ruleName: string]: ValidationRuleFunction } = {};

export function registerValidationRule(ruleName: string, ruleFn: ValidationRuleFunction): void {
    validationRulesRegistry[ruleName] = ruleFn;
}

export function getValidationRule(ruleName: string): ValidationRuleFunction | undefined {
    return validationRulesRegistry[ruleName] || validationRulesRegistry[ruleName.toLowerCase()];
}

function parseDate(value: any): Date | null {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}

registerValidationRule("dateBefore", (value, param: string) => {
    const inputDate = parseDate(value);
    const maxDate = parseDate(param);
    const valid = inputDate && maxDate && inputDate < maxDate;
    return {
        valid: !!valid,
        errorMessage: valid ? undefined : `Date must be before ${param}.`
    };
});

registerValidationRule("dateAfter", (value, param: string) => {
    const inputDate = parseDate(value);
    const minDate = parseDate(param);
    const valid = inputDate && minDate && inputDate > minDate;
    return {
        valid: !!valid,
        errorMessage: valid ? undefined : `Date must be after ${param}.`
    };
});

registerValidationRule("noFuture", (value) => {
    const inputDate = parseDate(value);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const valid = inputDate && inputDate <= now;
    return {
        valid: !!valid,
        errorMessage: valid ? undefined : "Date cannot be in the future.",
    };
});

registerValidationRule("noPast", (value) => {
    const inputDate = parseDate(value);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const valid = inputDate && inputDate >= now;
    return {
        valid: !!valid,
        errorMessage: valid ? undefined : "Date cannot be in the past.",
    };
});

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
