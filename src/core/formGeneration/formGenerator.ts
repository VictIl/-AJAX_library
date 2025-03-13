import { ParsedSchema, FieldDefinition } from "../../types";
import { createFormElement, createFieldElement } from "../renderFormEngine";
import { evaluateConditions } from "../conditionalLogicHandler";
import { validateField } from "../../formProcessing/validationEngine";
import { sendValidationRequest } from "../../formProcessing/ajaxHandler";
import { Logger } from "../../formProcessing/logger";

export function generateForm(parsedSchema: ParsedSchema, formData: Record<string, any>): HTMLElement {
    Logger.logInfo("Generating form...", "formGenerator");

    let updatedSchema = evaluateConditions(parsedSchema, formData);
    const formEl = createFormElement();

    updatedSchema.fields.forEach((field) => {
        if (field.isVisible !== false) {
            const fieldEl = createFieldElement(field);

            // Create error message container
            const errorContainer = document.createElement("div");
            errorContainer.classList.add("error-message");
            errorContainer.style.color = "red";

            fieldEl.addEventListener("input", (event) => {
                const target = event.target as HTMLInputElement;
                field.value = target.value;

                const validationResult = validateField(field);
                const isValid = validationResult.valid;

                fieldEl.classList.toggle("valid", isValid);
                fieldEl.classList.toggle("invalid", !isValid);

                errorContainer.innerText = isValid ? "" : validationResult.errorMessage || "Invalid input.";
                errorContainer.style.display = isValid ? "none" : "inline-block";

                updatedSchema = evaluateConditions(parsedSchema, formData);
                updateConditionalFields(updatedSchema, formEl);
            });

            if (field.asyncValidationEndpoint) {
                fieldEl.addEventListener("blur", async () => {
                    const validationResult = await sendValidationRequest(field.asyncValidationEndpoint!, field.id, field.value);
                    if (!validationResult.valid) {
                        fieldEl.style.borderColor = "red";
                        Logger.logWarning(`Async Validation Failed for ${field.id}: ${validationResult.errorMessage}`, "formGenerator");
                    } else {
                        fieldEl.style.borderColor = "green";
                    }
                });
            }

            formEl.appendChild(fieldEl);
            formEl.appendChild(errorContainer);
        } else {
            Logger.logInfo(`Field '${field.id}' is hidden due to conditional logic`, "formGenerator");
        }
    });

    Logger.logInfo("Form generated successfully.", "formGenerator");
    return formEl;
}

// hide/show fields based on new conditional evaluations
function updateConditionalFields(updatedSchema: ParsedSchema, formEl: HTMLElement) {
    updatedSchema.fields.forEach((field) => {
        const fieldEl = document.getElementById(field.id);
        if (!fieldEl) return;

        if (field.isVisible) {
            fieldEl.style.display = "block";
        } else {
            fieldEl.style.display = "none";
        }
    });
}
