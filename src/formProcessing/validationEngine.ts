// src/formProcessing/validationEngine.ts

import { getValidationRule } from "../repositories/validationRuleRepository";
import { FieldDefinition, ValidationResult, ValidationRule } from "../types";
import { Logger } from "./logger";

export function validateField(field: FieldDefinition): ValidationResult {
    field.value = typeof field.value === "string" ? sanitizeInput(field.value) : field.value;

    const errors: string[] = [];

    if (field.validations) {
        field.validations.forEach((rule: ValidationRule) => {
            const ruleFn = getValidationRule(rule.rule);

            if (!ruleFn) {
                errors.push(`Unknown validation rule: ${rule.rule}`);
                Logger.logError(`Unknown validation rule '${rule.rule}' for field '${field.id}'`, "validateField");
                return;
            }

            // ✅ Always pass `field` so fileType validation has access to it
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
    div.innerText = value; // Escape any potential HTML
    return div.innerHTML;
}