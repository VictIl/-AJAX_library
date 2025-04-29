import { ParsedSchema, FieldDefinition } from "../types";
/**
 * Shows a specific form field container based on its field ID.
 * Safely checks for DOM existence and prevents redundant operations.
 *
 * @param fieldId - The ID of the field whose container should be displayed.
 */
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
/**
 * Hides a specific form field container based on its field ID.
 * Clears any user input inside the field and triggers update logic if applicable.
 *
 * @param fieldId - The ID of the field whose container should be hidden and cleared.
 */
function hideField(fieldId: string): void {
    const fieldEl = document.getElementById(`container-${fieldId}`);

    if (!fieldEl) {
        if (!document.body.contains(document.getElementById("submit-btn"))) return;
        console.warn(`Cannot hide '${fieldId}': Element not found in DOM`);
        return;
    }
    if (fieldEl.style.display == "none") return;
    fieldEl.style.display = "none";
    //new
    const input = fieldEl.querySelector("input, select, textarea") as HTMLInputElement | HTMLSelectElement | null;
    if (input) {
        if (input.type === "checkbox") input.checked = false;
        else if (input.type === "radio") {
            const radios = fieldEl.querySelectorAll(`input[type="radio"]`);
            radios.forEach(r => (r as HTMLInputElement).checked = false);
        } else {
            input.value = "";
        }
        const updateFn = (document.querySelector("form") as any)?.__fieldUpdateMap?.[fieldId];
        if (updateFn) {
            updateFn();
        } else {
            const input = document.querySelector(`#${fieldId}`) as HTMLElement;
            input?.dispatchEvent(new Event("input", { bubbles: true }));
        }

    }
}
/**
 * Evaluates conditional triggers defined in the parsed schema based on current form data.
 * Dynamically shows or hides fields depending on the matched trigger conditions.
 *
 * @param parsedSchema - The parsed schema object containing all field definitions and triggers.
 * @param currentFormData - The current state of form data (field values).
 * @returns A new ParsedSchema object with updated field visibility states.
 */
export function evaluateConditions(
    parsedSchema: ParsedSchema,
    currentFormData: Record<string, any>
): ParsedSchema {
    const updatedFields: FieldDefinition[] = parsedSchema.fields.map(field => {

        if (!field.triggers || field.triggers.length === 0) return field;

        const currentValue = currentFormData[field.id];
        let matchedTrigger = field.triggers.find(trigger => {
            const expectedValues = Array.isArray(trigger.value)
                ? trigger.value
                : [trigger.value];
            return expectedValues.includes(currentValue);
        });

        if (matchedTrigger) {
            // If there is a matching trigger → apply its show/hide rules
            matchedTrigger.showFields?.forEach(showField);
            matchedTrigger.hideFields?.forEach(hideField);
        } else {
            // If no trigger matched → hide all fields that any trigger would show
            field.triggers.forEach(trigger => {
                trigger.showFields?.forEach(hideField);
                trigger.hideFields?.forEach(showField);
            });
        }
        return field;
    });

    return { ...parsedSchema, fields: updatedFields };
}