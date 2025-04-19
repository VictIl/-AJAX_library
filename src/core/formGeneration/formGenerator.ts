// src/core/FormGenerator.ts
import { ParsedSchema } from "../../types";
import {createFormElement, createFieldElement, createSubmitButton} from "../renderFormEngine";
import { evaluateConditions } from "../conditionalLogicHandler";
import { validateField } from "../../formProcessing/validationEngine";
import { AJAXHandler } from "../../formProcessing/ajaxHandler";
import { Logger } from "../../formProcessing/logger";
import { LayoutRenderer } from "./layoutEngine";
import { debounce } from "../../utils/debounce";
import {ErrorHandler} from "../../formProcessing/errorHandler";
import '../../../public/library.css';
import {StateManager} from "../../stateManagment/stateManager";
import {DefaultLocalRepository} from "../../repositories/defaultLocalRepository";

export class FormGenerator {
    private formId: string;
    private formEl: HTMLFormElement;
    private savedData: Record<string, any>;
    private debouncedSave: (data: any) => void;
    private errorHandler: ErrorHandler;

    constructor(
        private parsedSchema: ParsedSchema,
        private formData: Record<string, any>,
        private options?: {
            loggingEnabled?: boolean;
            developerErrorCallback?: (err: Error) => void;
            stateManager?: StateManager;
        }
    ) {
        this.formId = parsedSchema.formId || this.generateUUID();
        this.formEl = createFormElement();
        this.formEl.classList.add(`template-${parsedSchema.formOptions?.template || "default"}`);
        (this.formEl as any).__fieldUpdateMap = {};
        (this.formEl as any).__formDataRef = this.formData;
        (this.formEl as any).__fieldMap = Object.fromEntries(
            this.parsedSchema.fields.map(field => [field.id, field])
        );

        this.errorHandler = new ErrorHandler(this.formEl, {
            enableLogging: this.options?.loggingEnabled ?? true,
            developerErrorCallback: this.options?.developerErrorCallback
        });

        const stateManager = this.options?.stateManager ?? new StateManager(new DefaultLocalRepository());
       // stateManager.clearState(this.formId); //FOR TESTING
        this.savedData = stateManager.loadState(this.formId) || {};
        Object.assign(this.formData, this.savedData);
        this.debouncedSave = debounce((data) => stateManager.saveState(this.formId, data), 300);
    }

    public generate(): HTMLElement {
        Logger.logInfo("Generating form...", "FormGenerator");
        const updatedSchema = evaluateConditions(this.parsedSchema, this.formData);
        const submitBtn = createSubmitButton(this.parsedSchema.formOptions,this.formId);

        const layoutRenderer=new LayoutRenderer(this.parsedSchema.layout, this.formEl,
            this.parsedSchema.formOptions, updatedSchema.fields, this.errorHandler)
        const hasLayout = Array.isArray(this.parsedSchema.layout) && this.parsedSchema.layout.length > 0;
        if (!hasLayout) {
            Logger.logWarning("useSteps was enabled, but no layout was provided. Falling back to flat layout.", "FormGenerator");
            this.parsedSchema.formOptions!.useSteps = false;
            this.parsedSchema.formOptions!.showProgressBar = false;
        }
        this.parsedSchema.fields.forEach(field => {
            if (field.dependsOn && field.dataEndpoint && (field.type === "radio" || field.type === "select")) {
                const parentValue = this.formData[field.dependsOn];
                if (parentValue) {
                    void AJAXHandler.fetchOptionsWithValue(
                        field.dataEndpoint,
                        parentValue,
                        field.id,
                        this.formEl,
                        this.savedData[field.id]
                    );
                }
            }
        });


        const layoutMap = layoutRenderer.render();

        updatedSchema.fields.forEach(field => {
            const fieldWrapper = createFieldElement(field);
            const fieldEl = fieldWrapper.querySelector("input, select") as HTMLInputElement | HTMLSelectElement;

            let getValue = () => (field.type === "radio"
                ? (fieldWrapper.querySelector("input[type='radio']:checked") as HTMLInputElement)?.value || ""
                : fieldEl?.value);
            if (!fieldEl) return;

            const savedValue = this.savedData[field.id];
            if (field.type === "checkbox") {
                const checkbox = fieldEl as HTMLInputElement;
                const isChecked = typeof savedValue === "boolean" ? savedValue : false;

                checkbox.checked = isChecked;
                field.value = isChecked;
                this.formData[field.id] = isChecked;
            } else if (field.type !== "image" &&field.type!="radio"&&field.type !== "autocomplete" && savedValue !== undefined) {
                fieldEl.value = savedValue;
                field.value = savedValue;
            }else if (field.type === "select" && fieldEl instanceof HTMLSelectElement) {
                if (!savedValue && !fieldEl.value && fieldEl.options.length > 0) {
                    fieldEl.value = fieldEl.options[0].value;
                    field.value = fieldEl.value;
                    this.formData[field.id] = fieldEl.value;

                    const evt = new Event("input", { bubbles: true });
                    fieldEl.dispatchEvent(evt);
                }
            }
            if (field.type === "autocomplete" && typeof savedValue === "string") {
                fieldEl.value = savedValue;
                field.value = savedValue;
                this.formData[field.id] = savedValue;

                const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
                if (updateFn) updateFn();
            }


            if (field.type === "radio") {
                const radios = fieldWrapper.querySelectorAll(`input[type="radio"][name="${field.id}"]`) as NodeListOf<HTMLInputElement>;

                if (savedValue) {
                    radios.forEach((r) => {
                        if (r.value === savedValue) r.checked = true;
                    });
                }
                const checked = Array.from(radios).find(r => r.checked);
                const value = checked?.value ?? "";
                if (
                    !this.formData[field.id] ||
                    !Array.from(radios).some(r => r.value === this.formData[field.id])){
                    {
                    field.value = value;
                    this.formData[field.id] = value;
                }}

            }


            if (field.type !== "image" && field.type !== "checkbox") {
                const autocompleteMap: Record<string, string> = {
                    text: field.id === "name" ? "given-name" :
                        field.id === "surname" ? "family-name" :
                            field.id === "email" ? "email" : "on",
                    email: "email",
                    date: "bday",
                };

                fieldEl.setAttribute("autocomplete", autocompleteMap[field.type] || "on");
            }
            const errorContainer = fieldWrapper.querySelector(`#error-${field.id}`) as HTMLDivElement;

            const updateValue = (e?: Event) => {
                let value: any;

                if (field.type === "checkbox") {
                    const checkbox = fieldEl as HTMLInputElement;
                    value = checkbox.checked;
                } else if (field.type === "radio" && e?.target instanceof HTMLInputElement) {
                    value = e.target.value;
                } else {
                    value = (fieldEl as HTMLInputElement | HTMLSelectElement).value;
                }

                field.value = value;
                this.formData[field.id] = value;

                this.parsedSchema.fields.forEach(depField => {
                    if (
                        depField.dependsOn === field.id &&
                        depField.dataEndpoint
                    ) {
                        void AJAXHandler.fetchOptionsWithValue(
                            depField.dataEndpoint,
                            value,
                            depField.id,
                            this.formEl,
                            this.savedData[depField.id]
                        );
                    }
                });

                console.log("💾 Saving formData:", this.formData);
                this.debouncedSave({ ...this.formData });

                // Validation
                const result = validateField(field, this.errorHandler);
                fieldEl.classList.toggle("valid", result.valid);
                fieldEl.classList.toggle("invalid", !result.valid);

                if (!result.valid) {
                    errorContainer.innerText = result.errorMessage || "Invalid input.";
                    errorContainer.style.display = "inline-block";
                    this.errorHandler.showFieldError(field.id, result.errorMessage || "Invalid input");
                } else {
                    errorContainer.innerText = "";
                    errorContainer.style.display = "none";
                    this.errorHandler.clearFieldError(field.id);
                    evaluateConditions(this.parsedSchema, this.formData);
                }
            };
            (this.formEl as any).__fieldUpdateMap[field.id] = updateValue;

            if (field.type !== "radio") {
                fieldEl.addEventListener("input", updateValue);
            }
            if (field.type === "radio") {
                const radios = fieldWrapper.querySelectorAll(`input[type="radio"][name="${field.id}"]`);
                radios.forEach(r => r.addEventListener("change", updateValue));
            }
            if (field.type === "autocomplete") {
                fieldEl.addEventListener("focus", () => {
                    void AJAXHandler.fetchSuggestions(field.dataEndpoint!, "", field.id, this.formEl);
                });
                fieldEl.addEventListener("input", (e) => {
                    const val = (e.target as HTMLInputElement).value;
                    void AJAXHandler.fetchSuggestions(field.dataEndpoint!, val, field.id, this.formEl);
                });
            }

            if (field.asyncValidationEndpoint) {
                fieldEl.addEventListener("blur", async () => {
                    try {
                        const result = await AJAXHandler.sendValidationRequest(
                            field.asyncValidationEndpoint!,
                            field.id,
                            field.value
                        );
                        if (!result.valid) {
                            fieldEl.style.borderColor = "red";
                            this.errorHandler.showFieldError(field.id, result.errorMessage || "Validation failed");
                        } else {
                            fieldEl.style.borderColor = "green";
                            this.errorHandler.clearFieldError(field.id);
                        }
                    } catch (err) {
                        const message = err instanceof Error ? err.message : "Unknown error";
                        this.errorHandler.showFormError(`Network error: ${message}`);
                    }
                });
            }

            const wrapper = layoutMap.get(field.id) || this.createDefaultWrapper(field.id);

            Array.from(fieldWrapper.childNodes).forEach((child) => {
                wrapper.appendChild(child);
            });

            if (
                field.dataEndpoint &&
                (field.type === "select" || field.type === "radio")
            ) {
                const parentValue =field.dependsOn? this.formData[field.dependsOn]:"";

                void AJAXHandler.fetchOptionsWithValue(
                    field.dataEndpoint,
                    parentValue,
                    field.id,
                    this.formEl,
                    this.savedData[field.id]
                );

            }

            if (field.isVisible === false) {
                wrapper.style.display = "none";
            }
           if (!layoutMap.get(field.id)) this.formEl.appendChild(wrapper);
            this.formEl.appendChild(submitBtn);
        });
// After all fields rendered
        updatedSchema.fields.forEach(field => {
            if (
                field.type === "select" &&
                !field.dataEndpoint &&
                !this.formData[field.id]
            ) {
                const selectEl = this.formEl.querySelector(`select#${field.id}`) as HTMLSelectElement;
                if (selectEl && selectEl.options.length > 0) {
                    const defaultValue = selectEl.options[0].value;
                    selectEl.value = defaultValue;
                    this.formData[field.id] = defaultValue;
                    field.value = defaultValue;
                    const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
                    if (updateFn) updateFn();
                }
            }else if (
                field.type === "radio" && !field.dataEndpoint &&
                !this.formData[field.id]
            ) {
                const radios = this.formEl.querySelectorAll<HTMLInputElement>(
                    `input[type="radio"][name="${field.id}"]`
                );
                const firstRadio = radios[0];
                if (firstRadio) {
                    firstRadio.checked = true;
                    this.formData[field.id] = firstRadio.value;
                    field.value = firstRadio.value;

                    const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
                    if (updateFn) updateFn();
                }
            }
        });

        setTimeout(() => {
            evaluateConditions(this.parsedSchema, this.formData);
        }, 0);
        this.addGlobalFieldNavigation();
        this.injectStyles();
        return this.formEl;
    }

    private createDefaultWrapper(fieldId: string): HTMLDivElement {
        const wrapper = document.createElement("div");

        wrapper.id = `container-${fieldId}`;
        wrapper.classList.add("field-wrapper");
        return wrapper;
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

    private triggerSubmit(): void {
        const submitBtn = this.formEl.querySelector("button[type='submit']") as HTMLButtonElement;
        if (submitBtn && !submitBtn.disabled) {
            submitBtn.click();
        }
    }
    private addGlobalFieldNavigation(): void {
        const fields = Array.from(this.formEl.querySelectorAll("input, select, textarea"))
            .filter(el => !(el as HTMLInputElement).disabled);

        const total = fields.length;
        let currentIndex = 0;

        const focusAt = (index: number) => {
            if (fields[index]) {
                (fields[index] as HTMLElement).focus();
            }
        };

        this.formEl.addEventListener("keydown", (e) => {
            const isTextInput = (el: Element) =>
                el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT";
            if (!isTextInput(document.activeElement!)) return;

            switch (e.key) {
                case "Enter":
                    e.preventDefault();
                    currentIndex = fields.indexOf(document.activeElement as HTMLElement);
                    if (currentIndex == total - 1) {this.triggerSubmit();}
                    break;
                case "ArrowDown":
                    e.preventDefault();
                    currentIndex = (currentIndex + 1) % total;
                    focusAt(currentIndex);
                    break;
                case "ArrowUp":
                    e.preventDefault();
                    currentIndex = (currentIndex - 1 + total) % total;
                    focusAt(currentIndex);
                    break;
            }
        });
    }
}