import { ParsedSchema, FieldDefinition } from "../types";

function showField(fieldId: string): void {
    const fieldEl = document.getElementById(`container-${fieldId}`);
    if (!fieldEl) {
        if (!document.body.contains(document.getElementById("submit-btn"))) return;
        console.warn(`Cannot show '${fieldId}': Element not found in DOM`);
        return;
    }
    if (fieldEl.style.display !== "none") return;
    fieldEl.style.display = "block";
}

function hideField(fieldId: string): void {
    const fieldEl = document.getElementById(`container-${fieldId}`);

    if (!fieldEl) {
        if (!document.body.contains(document.getElementById("submit-btn"))) return;
        console.warn(`Cannot hide '${fieldId}': Element not found in DOM`);
        return;
    }
    if (fieldEl.style.display == "none") return;
    fieldEl.style.display = "none";
}


export function evaluateConditions(
    parsedSchema: ParsedSchema,
    currentFormData: Record<string, any>
): ParsedSchema {
    const updatedFields: FieldDefinition[] = parsedSchema.fields.map(field => {

        if (!field.triggers || field.triggers.length === 0) return field;

        const currentValue = currentFormData[field.id];
        let anyMatch = false;

        field.triggers.forEach(trigger => {
            const expectedValues = Array.isArray(trigger.value)
                ? trigger.value
                : [trigger.value];

            const match = expectedValues.includes(currentValue);
            if (match) {
                anyMatch = true;
                trigger.showFields?.forEach(showField);
                trigger.hideFields?.forEach(hideField);
            } else {
                trigger.showFields?.forEach(hideField);
                trigger.hideFields?.forEach(showField);
            }
        });

        return field;
    });

    return { ...parsedSchema, fields: updatedFields };
}