// conditionalLogicHandler.ts

import { ParsedSchema, ConditionalTrigger, FieldDefinition } from "../types";

export function evaluateConditions(
    parsedSchema: ParsedSchema,
    currentFormData: Record<string, any>
): ParsedSchema {
    //console.log("Evaluating conditions with form data:", currentFormData);

    const updatedFields: FieldDefinition[] = parsedSchema.fields.map(field => {
        if (!field.conditionalTriggers) {
            return field; // No conditions
        }

        let isVisible = true;

        field.conditionalTriggers.forEach(trigger => {
            const currentValue = currentFormData[trigger.fieldId];
            //console.log(`Checking condition: If ${trigger.fieldId} == ${trigger.value}, show/hide ${field.id}`);

            if (currentValue === trigger.value) {
                console.log(`Condition met! Showing '${field.id}'`);
                trigger.showFields?.forEach(fId => showField(fId));
                trigger.hideFields?.forEach(fId => hideField(fId));
            } else {
                console.log(`Condition not met. Hiding '${field.id}'`);
                isVisible = false;
            }
        });

        return { ...field, isVisible };
    });

    return {     ...parsedSchema,fields: updatedFields };
}

function showField(fieldId: string): void {
    console.log(`Attempting to show field: ${fieldId}`);
    const fieldEl = document.getElementById(`container-${fieldId}`);
    if (!fieldEl) {
        console.warn(`Cannot show '${fieldId}': Element not found in DOM`);
        return;
    }
    if (fieldEl) {
        fieldEl.style.display = "block";
    }
}

function hideField(fieldId: string): void {
    const fieldEl = document.getElementById(`container-${fieldId}`);
    if (fieldEl) {
        fieldEl.style.display = "none";
    }
}
