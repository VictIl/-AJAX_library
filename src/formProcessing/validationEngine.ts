import { getValidationRule } from "../repositories/validationRuleRepository";
import { FieldDefinition, ValidationResult, ValidationRule } from "../types";
import { Logger } from "./logger";
import { ErrorHandler } from "./errorHandler";
import {AJAXHandler} from "./ajaxHandler";

/**
 * Validates a field asynchronously by sending its value to a server endpoint.
 * Updates field appearance and error messages based on the response.
 *
 * @param field - The field to validate asynchronously.
 * @param errorHandler - Optional error handler instance for managing validation errors.
 * @param formId - Optional ID of the form, used for logging.
 * @returns A promise resolving to true if valid, or false if validation failed.
 */
export async function validateAsyncField(
    field: FieldDefinition,
    errorHandler?: ErrorHandler,
    formId?: string
): Promise<boolean> { // <-- NOTICE, returns boolean now
    if (!field.asyncValidationEndpoint) return true;

    try {
        const result = await AJAXHandler.sendValidationRequest(
            field.asyncValidationEndpoint,
            field.id,
            field.value
        );

        const fieldEl = document.getElementById(field.id) as HTMLInputElement | HTMLSelectElement;
        if (!fieldEl) return false;

        if (!result.valid) {
            fieldEl.classList.remove("valid");
            fieldEl.classList.add("invalid");
            fieldEl.style.borderColor = "red";
            const errorContainer = document.getElementById(`error-${field.id}`);
            if (errorContainer) {
                errorContainer.innerText = result.errorMessage || "Async validation failed";
                errorContainer.style.display = "inline-block";
            }

            errorHandler?.showFieldError(field.id, result.errorMessage || "Async validation failed");
            Logger.logWarning(`Async validation failed for field '${field.id}'`, "validateAsyncField", formId);
            return false;
        } else {

            fieldEl.classList.remove("invalid");
            fieldEl.classList.add("valid");
            fieldEl.style.borderColor = "green";
            errorHandler?.clearFieldError(field.id);
            return true;
        }
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error during async validation";
        Logger.logError(message, "validateAsyncField");
        errorHandler?.showFormError(`Async validation error: ${message}`);
        return false;
    }
}
/**
 * Validates a single field based on its defined validation rules.
 * Supports both synchronous and asynchronous validation.
 * Skips validation for hidden fields.
 *
 * @param field - The field definition to validate.
 * @param errorHandler - Optional error handler instance for managing validation errors.
 * @param formId - Optional ID of the form, used for logging.
 * @param asyncPromises - Optional array to collect pending async validations.
 * @returns A ValidationResult object containing validity status and optional error message(s).
 */
export function validateField(
    field: FieldDefinition,
    errorHandler?: ErrorHandler, formId?: string,  asyncPromises?: Promise<boolean>[]
): ValidationResult {
    const container = document.getElementById(`container-${field.id}`);
    if (container && container.style.display === "none") {
        return { valid: true };
    }
    field.value = typeof field.value === "string" ? sanitize(field.value) : field.value;
    if (field.type === "checkbox") {
        const checkboxEl = document.getElementById(field.id) as HTMLInputElement;
        field.value = checkboxEl?.checked || false;
    }else if (field.type === "radio") {
        const checked = document.querySelector(`input[type="radio"][name="${field.id}"]:checked`) as HTMLInputElement;
        field.value = checked?.value || "";
    }
    const errors: string[] = [];

    if (field.validations) {
        field.validations.forEach((rule: ValidationRule) => {
            const ruleFn = getValidationRule(rule.rule);

            if (!ruleFn) {
                const message = `Unknown validation rule: ${rule.rule}`;
                errors.push(message);
                Logger.logError(message, "validateField");
                errorHandler?.logDevError(new Error(message));
                return;
            }
            const validationResult = ruleFn(field.value, rule.value, field);

            if (!validationResult.valid) {
                errors.push(validationResult.errorMessage || `Validation failed for rule: ${rule.rule}`);
                Logger.logWarning(`Validation failed for field '${field.id}': ${validationResult.errorMessage}`, "validateField", formId);
            }
        });
    }
    if (field.asyncValidationEndpoint && errors.length === 0 && asyncPromises) {
        asyncPromises.push(validateAsyncField(field, errorHandler, formId));
    }


    return {
        valid: errors.length === 0,
        //errorMessage: errors.length > 0 ? errors.join(" | ") : undefined,
        errorMessage: errors.length > 0
            ? `${errors.slice(0, 2).join(" | ")}${errors.length > 2 ? " | ..." : ""}`
            : undefined,
    };
}
/**
 * Sanitizes a string by escaping special HTML characters.
 * Prevents potential XSS attacks by using a temporary DOM element.
 *
 * @param value - The raw input string to sanitize.
 * @returns The sanitized string with special characters safely escaped.
 */
 function sanitize(value: string): string {
    const div = document.createElement("div");
    div.textContent = value;
    return div.textContent || "";
}
/**
 * Sanitizes user input for safe insertion into HTML.
 * Encodes characters by assigning input text to a DOM element and reading the resulting HTML.
 *
 * @param value - The raw input string to sanitize.
 * @returns The sanitized HTML-encoded string.
 */
export function sanitizeInput(value: string): string {
    const div = document.createElement("div");
    div.innerText = value;
    return div.innerHTML;
}
/**
 * Validates all fields within a specific step container.
 * Updates field appearance and error messages based on validation results.
 * Collects and waits for all pending async validations.
 *
 * @param container - The HTML container element for the step.
 * @param fieldDefs - All available field definitions.
 * @param errorHandler - Error handler instance for managing validation errors.
 * @param formId - Optional ID of the form, used for logging.
 * @returns A Promise resolving to true if all fields are valid, or false otherwise.
 */
export async function validateFieldsInStep(
    container: HTMLElement,
    fieldDefs: FieldDefinition[],
    errorHandler: ErrorHandler, formId?: string
): Promise<boolean>  {
    const fields = Array.from(container.querySelectorAll("input, select, textarea"));
    const fieldMap = new Map(fieldDefs.map(def => [def.id, def]));
    let isValid = true;
    const asyncValidations: Promise<boolean>[] = [];

    fields.forEach((el) => {
        const fieldId = el.id;
        const fieldDef = fieldMap.get(fieldId);
        if (!fieldDef) return;

        const result = validateField(fieldDef, errorHandler, formId, asyncValidations);

        el.classList.toggle("valid", result.valid);
        el.classList.toggle("invalid", !result.valid);


        const errorContainer = document.querySelector(`#error-${fieldId}`) as HTMLElement;
        if (!result.valid && errorContainer) {
            errorContainer.innerText = result.errorMessage || "Invalid";
            errorContainer.style.display = "inline-block";
            isValid = false;
        } else if (errorContainer) {
            errorContainer.innerText = "";
            errorContainer.style.display = "none";
        }
    });
    await Promise.all(asyncValidations)
    return isValid;
}