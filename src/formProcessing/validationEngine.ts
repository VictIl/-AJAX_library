// src/formProcessing/validationEngine.ts

import { getValidationRule } from "../repositories/validationRuleRepository";
import { FieldDefinition, ValidationResult, ValidationRule } from "../types";
import { Logger } from "./logger";
import { ErrorHandler } from "./errorHandler";


export function validateField(
    field: FieldDefinition,
    errorHandler?: ErrorHandler
): ValidationResult {
    const container = document.getElementById(`container-${field.id}`);
    if (container && container.style.display === "none") {
        return { valid: true };
    }
    field.value = typeof field.value === "string" ? sanitizeInput(field.value) : field.value;
    if (field.type === "checkbox") {
        const checkboxEl = document.getElementById(field.id) as HTMLInputElement;
        field.value = checkboxEl?.checked || false;
    }else if (field.type === "radio") {
        const checked = document.querySelector(`input[type="radio"][name="${field.id}"]:checked`) as HTMLInputElement;
        field.value = checked?.value || "";
        console.log(`🔍 Validating radio '${field.id}':`, field.value);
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
                Logger.logWarning(`Validation failed for field '${field.id}': ${validationResult.errorMessage}`, "validateField");
            }
        });
    }

    return {
        valid: errors.length === 0,
        errorMessage: errors.length > 0 ? errors.join(" | ") : undefined,
    };
}

function sanitizeInput(value: string): string {
    const div = document.createElement("div");
    div.innerText = value;
    return div.innerHTML;
}

export function validateFieldsInStep(
    container: HTMLElement,
    fieldDefs: FieldDefinition[],
    errorHandler: ErrorHandler
): boolean {
    const fields = Array.from(container.querySelectorAll("input, select, textarea"));
    const fieldMap = new Map(fieldDefs.map(def => [def.id, def]));
    let isValid = true;

    fields.forEach((el) => {
        const fieldId = el.id;
        const fieldDef = fieldMap.get(fieldId);
        if (!fieldDef) return;

        const result = validateField(fieldDef, errorHandler);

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

    return isValid;
}
