// src/core/FormGenerator.ts
import { ParsedSchema } from "../../types";
import {createFormElement, createFieldElement, createSubmitButton} from "../renderFormEngine";
import { evaluateConditions } from "../conditionalLogicHandler";
import { validateField } from "../../formProcessing/validationEngine";
import { AJAXHandler } from "../../formProcessing/ajaxHandler";
import { Logger } from "../../formProcessing/logger";
import { LayoutRenderer } from "./layoutEngine";
import { StateManager } from "../../stateManagment/stateManager";
import { debounce } from "../../utils/debounce";
import {FormLibrary} from "../../formLibrary";
import {ErrorHandler} from "../../formProcessing/errorHandler";
import '../../../public/library.css';

export class FormGenerator {
    private formId: string;
    private formEl: HTMLFormElement;
    private savedData: Record<string, any>;
    private debouncedSave: (data: any) => void;
    private errorHandler: ErrorHandler;

    constructor(
        private parsedSchema: ParsedSchema,
        private formData: Record<string, any>,
        // private stateManager: StateManager,
        // private errorHandler: ErrorHandler
    ) {
        this.formId = parsedSchema.formId || this.generateUUID();
        this.formEl = createFormElement();
        this.formEl.classList.add(`template-${parsedSchema.formOptions?.template || "default"}`);


        this.errorHandler = new ErrorHandler(this.formEl, {
            enableLogging: FormLibrary.config.loggingEnabled,
            developerErrorCallback: FormLibrary.config.developerErrorCallback
        });

       const stateManager = FormLibrary.stateManager;
        this.savedData =  stateManager.loadState(this.formId) || {};

        Object.assign(this.formData, this.savedData);

        this.debouncedSave = debounce((data) => stateManager.saveState(this.formId, data), 300);
        this.errorHandler = this.errorHandler|| new ErrorHandler(this.formEl, {
            enableLogging: true,
            developerErrorCallback: (e: any) => console.warn("Dev error caught:", e)
        });
    }

    public generate(): HTMLElement {
        Logger.logInfo("Generating form...", "FormGenerator");
        const updatedSchema = evaluateConditions(this.parsedSchema, this.formData);
        const submitBtn = createSubmitButton(this.parsedSchema.formOptions);

        const layoutRenderer=new LayoutRenderer(this.parsedSchema.layout, this.formEl,
            this.parsedSchema.formOptions, updatedSchema.fields, this.errorHandler)
        const layoutMap = layoutRenderer.render();
        evaluateConditions(this.parsedSchema, this.formData);

        updatedSchema.fields.forEach(field => {
            const fieldWrapper = createFieldElement(field);
            const fieldEl = fieldWrapper.querySelector("input, select") as HTMLInputElement | HTMLSelectElement;

            let getValue = () => (field.type === "radio"
                ? (fieldWrapper.querySelector("input[type='radio']:checked") as HTMLInputElement)?.value || ""
                : fieldEl?.value);
            if (!fieldEl) return;

            const savedValue = this.savedData[field.id];
            if (field.type !== "image" && savedValue !== undefined) {
                fieldEl.value = savedValue;
                field.value = savedValue;
            }

            fieldEl.setAttribute("autocomplete", "off");
           // const errorContainer = this.createErrorContainer();
            const errorContainer = fieldWrapper.querySelector(`#error-${field.id}`) as HTMLDivElement;

            fieldEl.addEventListener("input", (event) => {
                const target = event.target as HTMLInputElement | HTMLSelectElement;
               //old: field.value = target.value;
                //new
                const value = getValue();
                field.value = value;

               // old: this.formData[field.id] = target.value;
                this.formData[field.id] = value;
                this.debouncedSave({ ...this.formData });
                //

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
            });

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

            //wrapper.appendChild(fieldWrapper);
            Array.from(fieldWrapper.childNodes).forEach((child) => {
                wrapper.appendChild(child);
            });

            if (!layoutMap.get(field.id)) this.formEl.appendChild(wrapper);
            this.formEl.appendChild(submitBtn);

        });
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

    // private createErrorContainer(): HTMLDivElement {
    //     const div = document.createElement("div");
    //     div.classList.add("error-message");
    //     div.style.color = "red";
    //     return div;
    // }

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

    // private addGlobalFieldNavigation(): void {
    //
    //     if (this.parsedSchema.formOptions?.useSteps) {
    //         this.formEl.addEventListener("keydown", (e) => {
    //             if (e.key === "Enter") {
    //                 const nextBtn = this.formEl.querySelector(".step-nav button:last-of-type") as HTMLButtonElement;
    //                 if (nextBtn && nextBtn.offsetParent !== null) {
    //                     e.preventDefault();
    //                     nextBtn.click(); // triggers next or submit
    //                 }
    //             }
    //         });
    //     } else {
    //         this.formEl.addEventListener("keydown", (e) => {
    //             if (e.key === "Enter") {
    //                 const submit = this.formEl.querySelector("button[type='submit']") as HTMLButtonElement;
    //                 if (submit) {
    //                     e.preventDefault();
    //                     submit.click();
    //                 }
    //             }
    //         });
    //     }
    //     const focusable = Array.from(this.formEl.querySelectorAll("input, select, textarea"))
    //         .filter(el => (el as HTMLElement).tabIndex !== -1);
    //
    //     let currentIndex = 0;
    //
    //     const focusAt = (index: number) => {
    //         if (focusable[index]) {
    //             (focusable[index] as HTMLElement).focus();
    //         }
    //     };
    //
    //     this.formEl.addEventListener("keydown", (e) => {
    //         if (e.key === "Enter" || e.key === "ArrowDown"|| e.key === "ArrowRight") {
    //             e.preventDefault();
    //             currentIndex = (currentIndex + 1) % focusable.length;
    //             focusAt(currentIndex);
    //         } else if (e.key === "ArrowUp" || e.key==="ArrowLeft") {
    //             e.preventDefault();
    //             currentIndex = (currentIndex - 1 + focusable.length) % focusable.length;
    //             focusAt(currentIndex);
    //         }
    //     });
    // }

}
