// src/core/FormGenerator.ts
import { ParsedSchema } from "../../types";
import {createFormElement, createFieldElement, createSubmitButton} from "../renderFormEngine";
import { evaluateConditions } from "../conditionalLogicHandler";
import {sanitizeInput, validateField, validateFieldsInStep} from "../../formProcessing/validationEngine";
import { AJAXHandler } from "../../formProcessing/ajaxHandler";
import { Logger } from "../../formProcessing/logger";
import { LayoutRenderer } from "./layoutEngine";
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
    private layoutRenderer: LayoutRenderer | undefined;

    constructor(
        private parsedSchema: ParsedSchema,
        private formData: Record<string, any>,
        private options?: {
            loggingEnabled?: boolean;
            developerErrorCallback?: (err: Error) => void;
            stateManager?: StateManager;
            forwardWarningsAsErrors?: boolean;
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
        Logger.configure({
            loggingEnabled: this.options?.loggingEnabled ?? true,
            developerErrorCallback: this.options?.developerErrorCallback,
            forwardWarningsAsErrors: this.options?.forwardWarningsAsErrors ?? false,
        });

        this.errorHandler = new ErrorHandler(this.formEl, {
            enableLogging: this.options?.loggingEnabled ?? true,
            developerErrorCallback: this.options?.developerErrorCallback
        });
        (this.formEl as any).__errorHandler = this.errorHandler;

        const stateManager = this.options?.stateManager ?? new StateManager(new DefaultLocalRepository());
       // stateManager.clearState(this.formId); //FOR TESTING
        this.savedData = stateManager.loadState(this.formId) || {};
        Object.assign(this.formData, this.savedData);
       // this.debouncedSave = debounce((data) => stateManager.saveState(this.formId, data), 300);
        this.debouncedSave = stateManager.debouncedSave(this.formId, this.formData);

    }

    public generate(): HTMLElement {
        Logger.logInfo("Generating form...", "FormGenerator", this.formId);

        const updatedSchema = evaluateConditions(this.parsedSchema, this.formData);
        const submitBtn = createSubmitButton(this.parsedSchema.formOptions,this.formId);
        submitBtn.addEventListener("click", (e) => {
            e.preventDefault();
            this.triggerSubmit();
        });

        this.layoutRenderer=new LayoutRenderer(this.parsedSchema.layout, this.formEl,
          this.parsedSchema.formOptions, updatedSchema.fields, this.errorHandler);
        const hasLayout = Array.isArray(this.parsedSchema.layout) && this.parsedSchema.layout.length > 0;
        if (!hasLayout) {
            Logger.logWarning("useSteps was enabled, but no layout was provided. Falling back to flat layout.", "FormGenerator", this.formId);
            this.parsedSchema.formOptions!.useSteps = false;
            this.parsedSchema.formOptions!.showProgressBar = false;
        }
        this.parsedSchema.fields.forEach(field => {
            if (field.dependsOn && field.dataEndpoint && (field.type === "radio" || field.type === "select"|| field.type === "autocomplete")) {
                const parentValue = this.formData[field.dependsOn];
                if (parentValue) {
                    if (field.type === "radio" || field.type === "select") {
                        void AJAXHandler.fetchOptionsWithValue(
                            field.dataEndpoint,
                            parentValue,
                            field.id,
                            this.formEl,
                            this.savedData[field.id]
                        );
                    } else if (field.type === "autocomplete") {
                        void AJAXHandler.fetchSuggestions(
                            field.dataEndpoint,
                            parentValue,
                            field.id,
                            this.formEl
                        );
                    }
                }
            }
        });
        const layoutMap = this.layoutRenderer.render();

        updatedSchema.fields.forEach(field => {
            const fieldWrapper = createFieldElement(field);
            const fieldEl = fieldWrapper.querySelector("input, select, textarea") as HTMLInputElement | HTMLSelectElement;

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
                fieldEl.value=savedValue;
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
            if (
                (field.type === "text" || field.type === "textarea") &&
                field.validations?.some(v => v.rule === "maxLength")
            ) {
                const inputEvent = new Event("input", { bubbles: true });
                fieldEl.dispatchEvent(inputEvent);
            }
            const errorContainer = fieldWrapper.querySelector(`#error-${field.id}`) as HTMLDivElement;

            const updateValue = (e?: Event) => {
                let value: any;
                if (field.type === "checkbox") {
                    const checkbox = fieldEl as HTMLInputElement;
                    value = checkbox.checked;
                } else if (field.type === "radio"  && e?.target instanceof HTMLInputElement) {
                    value = e.target.value;
                }else if (field.type === "phone") {
                    const input = fieldEl as HTMLInputElement;
                    const oldVal = input.value;
                    const oldPos = input.selectionStart||0;

                    // 1) Count how many digits were before the caret
                    const digitsBeforeCursor = oldVal
                        .slice(0, oldPos)
                        .replace(/\D/g, "")
                        .length;

                    // 2) Strip all non‐digits and re‐format
                    const digits = oldVal.replace(/\D/g, "");
                    let formatted: string;
                    if (digits.length > 6) {
                        formatted = `+${digits.slice(0,3)} ${digits.slice(3,6)} ${digits.slice(6)}`;
                    } else if (digits.length > 3) {
                        formatted = `+${digits.slice(0,3)} ${digits.slice(3)}`;
                    } else {
                        formatted = `+${digits}`;
                    }

                    // 3) Walk the formatted string to find the new cursor index
                    let cur = 0, seenDigits = 0;
                    while (cur < formatted.length && seenDigits < digitsBeforeCursor) {
                        if (/\d/.test(formatted[cur])) seenDigits++;
                        cur++;
                    }
                    input.value = formatted;
                    input.setSelectionRange(cur, cur);
                    value = formatted;
                }
                else {
                value = (fieldEl as HTMLInputElement | HTMLSelectElement).value;
            }
                field.value = value;
                this.formData[field.id] = value;
                this.updateDependentFields(field.id, value);

                console.log("💾 Saving formData:", this.formData);
                this.debouncedSave({ ...this.formData });

                // Validation
                const result = validateField(field, this.errorHandler,this.formId);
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
                    const parentValue = field.dependsOn ? this.formData[field.dependsOn] : undefined;
                    void AJAXHandler.fetchSuggestions(field.dataEndpoint!, "" , field.id, this.formEl,parentValue);
                });
                fieldEl.addEventListener("input", (e) => {
                    const typedValue = (e.target as HTMLInputElement).value;
                    const parentValue = field.dependsOn ? this.formData[field.dependsOn] : undefined;
                    void AJAXHandler.fetchSuggestions(field.dataEndpoint!, typedValue, field.id, this.formEl,parentValue);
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
     //   this.injectStyles();
        return this.formEl;
    }


    private updateDependentFields(fieldId: string, value: any): void {
        const queue: { fieldId: string; value: any }[] = [{ fieldId, value }];

        while (queue.length > 0) {
            const { fieldId: currentFieldId, value: currentValue } = queue.shift()!;

            this.parsedSchema.fields.forEach(depField => {
                if (depField.dependsOn === currentFieldId && depField.dataEndpoint) {
                    if (depField.type === "radio" || depField.type === "select") {
                        void AJAXHandler.fetchOptionsWithValue(
                            depField.dataEndpoint,
                            currentValue,
                            depField.id,
                            this.formEl,
                            this.savedData[depField.id]
                        );
                    } else if (depField.type === "autocomplete") {
                        void AJAXHandler.fetchSuggestions(
                            depField.dataEndpoint,
                            "",
                            depField.id,
                            this.formEl,
                            currentValue
                        );
                    }
                    const nextValue = this.formData[depField.id];
                    if (nextValue !== undefined && nextValue !== null) {
                        queue.push({ fieldId: depField.id, value: nextValue });
                    }
                }
            });
        }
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
           // link.href = "/library.css";
            link.href = "./dist/styles/library.css";
            document.head.appendChild(link);
        }
    }

    private generateUUID(): string {
        return crypto.randomUUID();
    }

    private async triggerSubmit(): Promise<void> {
        Object.keys(this.formData).forEach(key => {
            const val = this.formData[key];
            if (typeof val === "string") {
                this.formData[key] = sanitizeInput(val);
            }
        });
        const isValid = await this.validateBeforeSubmit();
       // const isValid = this.validateBeforeSubmit();
console.log("submit thinks this is ",isValid);
        if (isValid) {
            const submitEvent = new Event("formSubmitted", { bubbles: true });
            this.formEl.dispatchEvent(submitEvent);

            if (this.parsedSchema.formOptions?.clearOnSubmit) {
                const stateManager = this.options?.stateManager ?? new StateManager(new DefaultLocalRepository());

                if (this.parsedSchema.formOptions?.clearOnSubmit) {
                    setTimeout(() => {
                        this.resetForm();
                    }, 0);
                }
                stateManager.clearState(this.formId);
            }
        } else {
            console.warn("Submission blocked due to failed validation.");
        }
    }

    private async validateBeforeSubmit(): Promise<boolean> {
        let firstInvalidFieldId: string | null = null;

        // if (this.parsedSchema.formOptions?.useSteps) {
        //     const stepContainer = this.formEl.querySelector(".form-step[data-step-index]:not([style*='display: none'])") as HTMLElement;
        //     if (stepContainer) {
        //         return validateFieldsInStep(stepContainer, this.parsedSchema.fields, this.errorHandler,this.formId);
        //     }
        // }
        const allFields = this.formEl.querySelectorAll("input, select, textarea");
        let isValid = true;
        const asyncValidations: Promise<boolean>[] = [];

        allFields.forEach((el) => {
            const id = el.id || el.getAttribute("name");
            if (!id) return;

            const fieldDef = this.parsedSchema.fields.find(f => f.id === id);
            if (!fieldDef) return;

            const result = validateField(fieldDef, this.errorHandler, this.formId, asyncValidations);
            el.classList.toggle("valid", result.valid);
            el.classList.toggle("invalid", !result.valid);
            if (!result.valid && !firstInvalidFieldId) {
                firstInvalidFieldId = id; //new
            }

            const errorContainer = document.querySelector(`#error-${id}`) as HTMLElement;
            if (!result.valid && errorContainer) {
                errorContainer.innerText = result.errorMessage || "Invalid";
                errorContainer.style.display = "inline-block";
                this.errorHandler?.showFieldError?.(id, result.errorMessage || "Invalid input");
                isValid = false;
            } else if (errorContainer) {
                errorContainer.innerText = "";
                errorContainer.style.display = "none";
                this.errorHandler?.clearFieldError?.(id);
            }
        });

        const asyncResults = await Promise.all(asyncValidations);
        if (asyncResults.includes(false)) {
            isValid = false;
        }
        if (firstInvalidFieldId && this.parsedSchema.formOptions?.useSteps) {
            this.layoutRenderer?.showStepContainingField(firstInvalidFieldId);
        }

        return isValid;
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
    public resetForm(): void {
        Object.keys(this.formData).forEach((key) => delete this.formData[key]);
        this.formEl.reset();

        // Refill formData with default DOM values
        this.parsedSchema.fields.forEach((field) => {
            const fieldEl = this.formEl.querySelector(`#${field.id}`) as HTMLInputElement | HTMLSelectElement;

            if (!fieldEl) return;

            if (field.type === "checkbox" && fieldEl instanceof HTMLInputElement) {
                this.formData[field.id] = fieldEl.checked;
            } else if (field.type === "radio") {
                const checked = this.formEl.querySelector(`input[type="radio"][name="${field.id}"]:checked`) as HTMLInputElement;
                this.formData[field.id] = checked?.value || "";
            } else {
                this.formData[field.id] = fieldEl.value;
            }

            const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
            if (updateFn) updateFn();
        });
        if (this.parsedSchema.formOptions?.useSteps) {
            this.layoutRenderer?.resetToFirstStep();
        }

        evaluateConditions(this.parsedSchema, this.formData);
    }

}