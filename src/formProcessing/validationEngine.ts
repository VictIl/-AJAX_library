// src/formProcessing/validationEngine.ts

import { getValidationRule } from "../repositories/validationRuleRepository";
import { FieldDefinition, ValidationResult, ValidationRule } from "../types";
import { Logger } from "./logger";

export function validateField(field: FieldDefinition): ValidationResult {
    const errors: string[] = [];

    if (field.validations) {
        field.validations.forEach((rule: ValidationRule) => {
            const ruleFn = getValidationRule(rule.rule);

            if (!ruleFn) {
                Logger.logError(`Unknown validation rule '${rule.rule}' for field '${field.id}'`, "validateField");
                errors.push(`Unknown validation rule: ${rule.rule}`);
                return;
            }

            const validationResult = ruleFn(field.value, rule.value);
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
