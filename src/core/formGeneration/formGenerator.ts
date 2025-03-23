// src/core/FormGenerator.ts
import { ParsedSchema } from "../../types";
import { createFormElement, createFieldElement } from "../renderFormEngine";
import { evaluateConditions } from "../conditionalLogicHandler";
import { validateField } from "../../formProcessing/validationEngine";
import { AJAXHandler } from "../../formProcessing/ajaxHandler";
import { Logger } from "../../formProcessing/logger";
import { renderLayoutMode } from "./layoutEngine";
import { StateManager } from "../../stateManagment/stateManager";
import { debounce } from "../../utils/debounce";
import { StateRepository } from "../../types";
import '../../../public/library.css';

export class FormGenerator {
    private formId: string;
    private formEl: HTMLFormElement;
    private savedData: Record<string, any>;
    private debouncedSave: (data: any) => void;

    constructor(
        private parsedSchema: ParsedSchema,
        private formData: Record<string, any>,
        private stateManager: StateManager
    ) {
        this.formId = parsedSchema.formId || this.generateUUID();
        this.savedData = this.stateManager.loadState(this.formId) || {};
        Object.assign(this.formData, this.savedData);
        this.formEl = createFormElement();
        this.debouncedSave = debounce((data) => this.stateManager.saveState(this.formId, data), 300);
    }

    public generate(): HTMLElement {
        Logger.logInfo("Generating form...", "FormGenerator");
        const updatedSchema = evaluateConditions(this.parsedSchema, this.formData);
        const layoutMap = renderLayoutMode(this.parsedSchema.layout, this.formEl);

        updatedSchema.fields.forEach(field => {
            const fieldWrapper = createFieldElement(field);
            const fieldEl = fieldWrapper.querySelector("input, select") as HTMLInputElement | HTMLSelectElement;

            if (!fieldEl) return;

            const savedValue = this.savedData[field.id];
            if (savedValue !== undefined) {
                fieldEl.value = savedValue;
                field.value = savedValue;
            }

            fieldEl.setAttribute("autocomplete", "off");
            const errorContainer = this.createErrorContainer();

            fieldEl.addEventListener("input", (event) => {
                const target = event.target as HTMLInputElement | HTMLSelectElement;
                field.value = target.value;
                this.formData[field.id] = target.value;
                this.debouncedSave({ ...this.formData });

                const result = validateField(field);
                fieldEl.classList.toggle("valid", result.valid);
                fieldEl.classList.toggle("invalid", !result.valid);
                errorContainer.innerText = result.valid ? "" : result.errorMessage || "Invalid input.";
                errorContainer.style.display = result.valid ? "none" : "inline-block";
            });

            if (field.asyncValidationEndpoint) {
                fieldEl.addEventListener("blur", async () => {
                    const result = await AJAXHandler.sendValidationRequest(field.asyncValidationEndpoint!, field.id, field.value);
                    fieldEl.style.borderColor = result.valid ? "green" : "red";
                });
            }

            const wrapper = layoutMap.get(field.id) || this.createDefaultWrapper(field.id);
            wrapper.appendChild(fieldEl);
            wrapper.appendChild(errorContainer);
            if (!layoutMap.get(field.id)) this.formEl.appendChild(wrapper);
        });

        this.injectStyles();
        return this.formEl;
    }

    private createDefaultWrapper(fieldId: string): HTMLDivElement {
        const wrapper = document.createElement("div");
        wrapper.id = `container-${fieldId}`;
        wrapper.classList.add("field-wrapper");
        return wrapper;
    }

    private createErrorContainer(): HTMLDivElement {
        const div = document.createElement("div");
        div.classList.add("error-message");
        div.style.color = "red";
        return div;
    }

    private injectStyles() {
        if (!document.getElementById("library-css")) {
            const link = document.createElement("link");
            link.id = "library-css";
            link.rel = "stylesheet";
            link.href = "/library.css";
            document.head.appendChild(link);
        }
    }

    private generateUUID(): string {
        return crypto.randomUUID();
    }
}
