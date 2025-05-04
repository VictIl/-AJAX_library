import {FieldDefinition, ValidationResult} from "../types";
/**
 * Type alias for validation functions used in form fields.
 */
export type ValidationRuleFunction = (value: any, params?: any, field?: FieldDefinition) => ValidationResult;
/**
 * Internal registry of all validation rules by name.
 */
const validationRulesRegistry: { [ruleName: string]: ValidationRuleFunction } = {};
/**
 * Registers a custom validation rule.
 */
export function registerValidationRule(ruleName: string, ruleFn: ValidationRuleFunction): void {
    if (!validationRulesRegistry[ruleName]) validationRulesRegistry[ruleName] = ruleFn;
}
/**
 * Retrieves a registered validation rule by name.
 */
export function getValidationRule(ruleName: string): ValidationRuleFunction | undefined {
    return validationRulesRegistry[ruleName] || validationRulesRegistry[ruleName.toLowerCase()];
}
function parseDate(value: any): Date | null {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}
/**
 * Replaces an existing validation rule with a new function.
 * Returns true if modification is successful, false if the rule does not exist.
 */
export function modifyValidationRule(ruleName: string, newRuleFn: ValidationRuleFunction): boolean {
    if (validationRulesRegistry[ruleName]) {
        validationRulesRegistry[ruleName] = newRuleFn;
        return true;
    } else {
        console.warn(`Cannot modify '${ruleName}' because it is not registered.`);
        return false;
    }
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
registerValidationRule("dateRangeValid", (value: any): ValidationResult => {
    if (!value?.start || !value?.end) return { valid: true };
    const startDate = new Date(value.start);
    const endDate = new Date(value.end);
    const valid = startDate <= endDate;
    return {
        valid,
        errorMessage: valid ? undefined : "End date must not be before start date.",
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

    if (!field || field.type !== "autocomplete") {return { valid: true };}
    const dropdownEl = document.querySelector(`.custom-dropdown[data-for="${field.id}"]`) as HTMLElement;
    if (!dropdownEl) return { valid: true };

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
    if (typeof value !== "string") value=String(value);
    const isValid = value.length <= params.length;

    return {
        valid: isValid, errorMessage: isValid ? undefined : params.message
            || `Must be ${params.length} characters or fewer.`,
    };
});
registerValidationRule("numInRange", (value: unknown, params: { min?: number; max?: number; message?: string }): ValidationResult => {
    const num = typeof value === "number" ? value : parseFloat(value as string);
    const isValid = !isNaN(num) && (params.min === undefined || num >= params.min) &&
        (params.max === undefined || num <= params.max);

    return {
        valid: isValid, errorMessage: isValid
            ? undefined : params.message || `Number must be between ${params.min} and ${params.max}.`,
    };
});
registerValidationRule("dateAfterField", (value, otherFieldId: string ): ValidationResult => {
    if (!value || !otherFieldId) return { valid: true };

    const form = document.querySelector("form");
    const otherInput = form?.querySelector(`#${otherFieldId}`) as HTMLInputElement | null;

    if (!otherInput || !otherInput.value) {
        return {valid: false, errorMessage: "Start date must be selected first."
        };
    }
    const current = new Date(value);
    const other = new Date(otherInput.value);
    const valid = current >= other;
    return {
        valid,
        errorMessage: valid ? undefined : "End date must be on or after the start date.",
    };
});
