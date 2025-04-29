// repositories/validationRuleRepository.ts

import {FieldDefinition, ValidationResult} from "../types";

export type ValidationRuleFunction = (value: any, params?: any, field?: FieldDefinition) => ValidationResult;


const validationRulesRegistry: { [ruleName: string]: ValidationRuleFunction } = {};

export function registerValidationRule(ruleName: string, ruleFn: ValidationRuleFunction): void {
    if (!validationRulesRegistry[ruleName]) validationRulesRegistry[ruleName] = ruleFn;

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
    const isValid =
        (typeof value === "string" && value.trim().length > 0) ||
        (typeof value === "boolean" && value);

    return {
        valid: isValid,
        errorMessage: isValid ? undefined : "This field is required.",
    };
});
registerValidationRule("strongPassword", (value: any): ValidationResult => {
    if (typeof value !== "string") return { valid: false, errorMessage: "Password must be a string." };

    const minLength = value.length >= 8;
    const hasUpper = /[A-Z]/.test(value);
    const hasLower = /[a-z]/.test(value);
    const hasNumber = /[0-9]/.test(value);

    const isValid = minLength && hasUpper && hasLower && hasNumber;
    return {
        valid: isValid,
        errorMessage: isValid
            ? undefined
            : "Password must be at least 8 characters and contain upper, lower, and a number."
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

registerValidationRule("mustBeFromOptions", (value: any, params: undefined, field?: FieldDefinition): ValidationResult => {

    if (!field || field.type !== "autocomplete") {
        return { valid: true }; // Don't validate if not restricted
    }
    // const datalist = document.querySelector(`datalist#list-${field.id}`) as HTMLDataListElement;
    // const allowed = Array.from(datalist?.options || []).map(opt => opt.value);

    const dropdownEl = document.querySelector(`.custom-dropdown[data-for="${field.id}"]`) as HTMLElement;
    if (!dropdownEl) return { valid: true }; // fail silently if dropdown is not rendered

    const allowed = Array.from(dropdownEl.querySelectorAll('[data-value]'))
        .map(el => (el as HTMLElement).dataset.value?.trim())
        .filter(Boolean);

    const isValid = allowed.includes(value);
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : "Please choose a valid option from the list.",
    };
});
registerValidationRule("phoneNumber", (value: any): ValidationResult => {
    const cleaned = String(value).replace(/\D/g, "");
    const isValid = cleaned.length >= 10 && cleaned.length <= 15;
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : "Please enter a valid phone number.",
    };
});
registerValidationRule("minLength", (value: any, params: { length: number; message?: string }): ValidationResult => {
    if (value === undefined || value === null) value = "";

    if (typeof value !== "string") value = String(value);
    const isValid = value.length >= params.length;
    return {
        valid: isValid,
        errorMessage: isValid ? undefined : params.message || `Must be at least ${params.length} characters long.`,
    };
});
registerValidationRule("maxLength", (value: any, params: { length: number, message?: string }): ValidationResult => {
    if (typeof value !== "string") value = String(value);
    const isValid = value.length <= params.length;

    return {
        valid: isValid,
        errorMessage: isValid
            ? undefined
            : params.message || `Must be ${params.length} characters or fewer.`,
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
