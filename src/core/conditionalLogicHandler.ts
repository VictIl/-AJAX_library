// conditionalLogicHandler.ts

import { ParsedSchema, ConditionalTrigger, FieldDefinition } from "../types";

export function evaluateConditions(
    parsedSchema: ParsedSchema,
    currentFormData: Record<string, any>
): ParsedSchema {
    const updatedFields: FieldDefinition[] = parsedSchema.fields.map(field => {
        if (!field.conditionalTriggers) {
            return field; // No conditions, return field as-is
        }

        let isVisible = true; // Default to visible

        field.conditionalTriggers.forEach(trigger => {
            const currentValue = currentFormData[trigger.fieldId];
            if (currentValue === trigger.value) {
                // Apply show/hide rules
                trigger.showFields?.forEach(fId => showField(fId));
                trigger.hideFields?.forEach(fId => hideField(fId));
            } else {
                // If condition not met, assume hiding
                isVisible = false;
            }
        });

        return { ...field, isVisible };
    });

    return { fields: updatedFields };
}

function showField(fieldId: string): void {
    const fieldEl = document.getElementById(fieldId);
    if (fieldEl) {
        fieldEl.style.display = "";
    }
}

function hideField(fieldId: string): void {
    const fieldEl = document.getElementById(fieldId);
    if (fieldEl) {
        fieldEl.style.display = "none";
    }
}
