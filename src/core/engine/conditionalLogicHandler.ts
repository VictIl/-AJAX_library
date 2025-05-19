import { ParsedSchema} from "../../types";
import {Logger} from "../../formProcessing/logger";
/**
 * Shows a specific form field container based on its field ID.
 * Safely checks for DOM existence and prevents redundant operations.
 *
 * @param fieldId - The ID of the field whose container should be displayed.
 * @param formId - The ID of the form, optional.
 */
function showField(fieldId: string,formId?:string): void {
    const fieldEl = document.getElementById(`container-${fieldId}`);
    if (!fieldEl) {
        if (!document.body.contains(document.getElementById("submit-btn"))) return;
        Logger.logWarning(`Cannot show '${fieldId}': Element not found in DOM`, "ConditionalLogicHandler",formId);
        return;
    }
    if (fieldEl.style.display !== "none") return;
    fieldEl.style.display = "block";
    Logger.logInfo(`Field '${fieldId}' shown`, "ConditionalLogicHandler", formId);
}
/**
 * Hides a specific form field container based on its field ID.
 * Clears any user input inside the field and triggers update logic if applicable.
 *
 * @param fieldId - The ID of the field whose container should be hidden and cleared.
 * @param formId - The ID of the form, optional.
 */
function hideField(fieldId: string,formId?:string): void {
    const fieldEl = document.getElementById(`container-${fieldId}`);

    if (!fieldEl) {
        if (!document.body.contains(document.getElementById("submit-btn"))) return;
        Logger.logWarning(`Cannot hide '${fieldId}': Element not found in DOM`, "ConditionalLogicHandler",formId);
        return;
    }
    if (fieldEl.style.display == "none") return;
    fieldEl.style.display = "none";
    Logger.logInfo(`Field '${fieldId}' hidden`, "ConditionalLogicHandler", formId);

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
 * Updates field visibility based on triggers in the schema and current form values.
 *
 * If a trigger matches the current value, its show/hide rules are applied.
 * If no trigger matches, fallback rules hide `showFields` (unless already shown)
 * and show `hideFields` (unless already hidden).This avoids conflicts when
 * multiple fields control the same target.
 *
 * @param parsedSchema - Parsed schema with field definitions and triggers.
 * @param currentFormData - Current form data (fieldId → value).
 * @param formId - Optional form identification.
 * @returns Updated schema (unchanged fields, used for consistency).
 */
export function evaluateConditions(
    parsedSchema: ParsedSchema,
    currentFormData: Record<string, any>, formId?:string
): ParsedSchema {
    const fieldsToShow = new Set<string>();
    const fieldsToHide = new Set<string>();
    parsedSchema.fields.forEach(field => {
        if (!field.triggers?.length) return;
        const currentValue = currentFormData[field.id];
        // collecting fields to show/hide based on matching trigger
        const matchedTrigger = field.triggers.find(trigger => {
            const expected = Array.isArray(trigger.value) ? trigger.value : [trigger.value];
            return expected.map(String).includes(String(currentValue));
        });
        if (matchedTrigger) {
            matchedTrigger.showFields?.forEach(f => fieldsToShow.add(f));
            matchedTrigger.hideFields?.forEach(f => fieldsToHide.add(f));
        } else {
            //only applying hides if no one else claimed to show it
            field.triggers.forEach(trigger => {
                trigger.showFields?.forEach(f => {
                    if (!fieldsToShow.has(f)) fieldsToHide.add(f);
                });
                trigger.hideFields?.forEach(f => {
                    if (!fieldsToHide.has(f)) fieldsToShow.add(f);
                });
            });
        }

    });
    // removing conflicts
    fieldsToShow.forEach(f => fieldsToHide.delete(f));
    fieldsToShow.forEach(f => showField(f, formId));
    fieldsToHide.forEach(f => hideField(f, formId));
    return parsedSchema;
}