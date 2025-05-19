import {FieldDefinition, ParsedSchema} from "../../types";
import {createFormElement, createFieldElement, createSubmitButton} from "./renderEngine";
import { evaluateConditions } from "./conditionalLogicHandler";
import {sanitizeInput, validateAsyncField, validateField} from "../../formProcessing/validationEngine";
import { AJAXHandler } from "../../formProcessing/ajaxHandler";
import { Logger } from "../../formProcessing/logger";
import { LayoutRenderer } from "./layoutEngine";
import {ErrorHandler} from "../../formProcessing/errorHandler";
import '../../../public/library.css';
import {StateManager} from "../../stateManagement/stateManager";
import {DefaultLocalRepository} from "../../repositories/defaultLocalRepository";
import {FormContextRegistry} from "../../utils/formContextRegistry";
/**
 * Main class responsible for dynamically generating a form based on a parsed JSON schema.
 * It handles layout rendering, field initialization, validation, state saving, and conditional updates.
 */
export class FormGenerator {
    private formId: string;
    private formEl: HTMLFormElement;
    private savedData: Record<string, any>;
    private debouncedSave: (data: any) => void;
    private errorHandler: ErrorHandler;
    private layoutRenderer: LayoutRenderer | undefined;
    /**
     * Initializes the form generator instance and prepares internal references for state, logging, and error handling.
     *
     * @param parsedSchema - Parsed JSON schema containing fields, layout, and options.
     * @param formData - Mutable reference to the object where form values are stored.
     * @param options - Optional configuration for logging, error handling, and state management.
     */
    constructor(
        private parsedSchema: ParsedSchema,
        private formData: Record<string, any>,
        private options?: {
            loggingEnabled?: boolean;
            developerErrorCallback?: (err: Error) => void;
            stateManager?: StateManager;
            forwardWarningsAsErrors?: boolean;
            onFieldChange?: (updatedData: Record<string, any>, changedFieldId: string) => void;
        }
    ) {
        if (!parsedSchema.fields.length) {
            if(this.options?.loggingEnabled)Logger.logError("Scheme is invalid. Form generation aborted.", "FormGenerator", undefined, parsedSchema.formId);
            throw new Error("Form schema must contain id and at least one valid field.");
        }
        this.formId = parsedSchema.formId || this.generateUUID();
        this.formEl = createFormElement();
        this.formEl.id = this.formId;
        this.formEl.classList.add(`template-${parsedSchema.formOptions?.template || "default"}`);
        if (!this.formEl.dataset.correlationId) {
            // generating a correlation ID for debugging if missing
            this.formEl.dataset.correlationId = this.generateUUID();
        }
        // attaching internal references for updates, state, and field lookup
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
        FormContextRegistry.set(this.formId, {
            formId: this.formId,
            correlationId: this.formEl.dataset.correlationId!,
            formEl: this.formEl
        });
        const stateManager = this.options?.stateManager ?? new StateManager(new DefaultLocalRepository());

        this.savedData = stateManager.loadState(this.formId) || {};
        Object.assign(this.formData, this.savedData);
        this.debouncedSave = stateManager.debouncedSave(this.formId, this.formData);

    }
    /**
     * Generates the form based on the parsed schema.
     * Attaches event listeners, initializes field values, applies layout,
     * and appends a submit button with validation logic.
     *
     * @returns The generated HTMLFormElement.
     */
    public generate(): HTMLElement {
        Logger.logInfo("Generating form...", "FormGenerator", this.formId);
        // evaluating initial visibility conditions before rendering
        const updatedSchema = evaluateConditions(this.parsedSchema, this.formData,this.formId);
        const submitBtn = createSubmitButton(this.parsedSchema.formOptions,this.formId);
        submitBtn.addEventListener("click", (e) => {
            e.preventDefault();
            this.triggerSubmit();
        });

        this.layoutRenderer=new LayoutRenderer(this.parsedSchema.layout, this.formEl,
          this.parsedSchema.formOptions, updatedSchema.fields, this.errorHandler);
        const hasLayout = Array.isArray(this.parsedSchema.layout) && this.parsedSchema.layout.length > 0;
        if (!hasLayout) {
            Logger.logWarning("No layout was provided. Falling back to flat layout.", "FormGenerator", this.formId);
            this.parsedSchema.formOptions!.useSteps = false;
            this.parsedSchema.formOptions!.showProgressBar = false;
        }
        this.parsedSchema.fields.forEach(field => {
            // preloading options for dependent fields with a known parent value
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
        // generating layout wrappers for fields
        const layoutMap = this.layoutRenderer.render();
        updatedSchema.fields.forEach(field => {
            // rendering field and retrieving main input element
            const fieldWrapper = createFieldElement(field);
            const fieldEl=fieldWrapper.querySelector("input, select, textarea") as HTMLInputElement | HTMLSelectElement;
            if (!fieldEl)return;
             const errorContainer=fieldWrapper.querySelector(`#error-${field.id}`) as HTMLDivElement;
            // assigning update function for value change, validation, and save
            const updateValue = this.createUpdateValueFunction(field, fieldEl, errorContainer);
            (this.formEl as any).__fieldUpdateMap[field.id] = updateValue;
            this.initializeFieldElement(field, fieldWrapper, fieldEl);

            if (field.type!=="radio") {
                // attaching input listener for syncing and validation
                fieldEl.addEventListener("input", updateValue);
            }
            if (field.type === "radio") {
                const radios = fieldWrapper.querySelectorAll(`input[type="radio"][name="${field.id}"]`);
                radios.forEach(r => r.addEventListener("change", updateValue));
            }
            if (field.type === "autocomplete") {
                fieldEl.addEventListener("focus", (e) => {
                    const typedValue = (e.target as HTMLInputElement).value;
                    const parentValue = field.dependsOn ? this.formData[field.dependsOn] : undefined;
                    void AJAXHandler.fetchSuggestions(field.dataEndpoint!, typedValue , field.id, this.formEl,parentValue);
                });
                fieldEl.addEventListener("input", (e) => {
                    const typedValue = (e.target as HTMLInputElement).value;
                    const parentValue = field.dependsOn ? this.formData[field.dependsOn] : undefined;
                    void AJAXHandler.fetchSuggestions(field.dataEndpoint!, typedValue, field.id, this.formEl,parentValue);
                });
            }
            // resolving wrapper and appending field elements
            const wrapper = layoutMap.get(field.id) || this.createDefaultWrapper(field.id);
            Array.from(fieldWrapper.childNodes).forEach((child) => {
                wrapper.appendChild(child);
            });
            if (field.dataEndpoint && (field.type === "select" || field.type === "radio")) {
                const parentValue =field.dependsOn? this.formData[field.dependsOn]:"";
                void AJAXHandler.fetchOptionsWithValue(
                    field.dataEndpoint, parentValue, field.id, this.formEl, this.savedData[field.id]
                );
            }
           if (!layoutMap.get(field.id)) this.formEl.appendChild(wrapper);
            this.formEl.appendChild(submitBtn);
        });

        updatedSchema.fields.forEach(field => {
            // auto-selecting default for plain select field
            if (field.type === "select" && !field.dataEndpoint && !this.formData[field.id]) {
                const selectEl = this.formEl.querySelector(`select#${field.id}`) as HTMLSelectElement;
                if (selectEl && selectEl.options.length > 0) {
                    const defaultValue = selectEl.options[0].value;
                    selectEl.value = defaultValue;
                    this.formData[field.id] = defaultValue;
                    field.value = defaultValue;
                    const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
                    if (updateFn) updateFn();
                }
            }else if (field.type === "radio" && !field.dataEndpoint && !this.formData[field.id]) {
                // auto-selecting default for plain radio field
                const radios = this.formEl.querySelectorAll<HTMLInputElement>(
                    `input[type="radio"][name="${field.id}"]`
                );
                const firstRadio = radios[0];
                if (firstRadio) {
                    firstRadio.checked = true;
                    this.formData[field.id]=firstRadio.value;
                    field.value = firstRadio.value;
                    const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
                    if(updateFn) updateFn();
                }
            }
        });
        setTimeout(() => {evaluateConditions(this.parsedSchema, this.formData);}, 0);
        this.addGlobalFieldNavigation();
        return this.formEl;
    }
    /**
     * Recursively updates dependent fields (radio/select/autocomplete) by re-fetching their options
     * when their parent field value changes.
     *
     * @param fieldId - The ID of the field whose value has changed.
     * @param value - The new value of the field.
     */
    private updateDependentFields(fieldId: string, value: any): void {
        // creating a queue to track dependency resolution chain
        const queue: { fieldId: string; value: any }[] = [{ fieldId, value }];
        while (queue.length>0){
            const { fieldId: currentFieldId, value: currentValue } = queue.shift()!;

            this.parsedSchema.fields.forEach(depField => {
                if (depField.dependsOn === currentFieldId && depField.dataEndpoint) {
                    // fetching updated options for dependent select/radio fields
                    if (depField.type === "radio" || depField.type === "select") {
                        void AJAXHandler.fetchOptionsWithValue(
                            depField.dataEndpoint, currentValue, depField.id, this.formEl, this.savedData[depField.id]
                        );
                    } else if (depField.type === "autocomplete") {
                        //reset value
                        const inputEl = this.formEl.querySelector(`#${depField.id}`) as HTMLInputElement;
                        if (inputEl) inputEl.value = "";
                        depField.value = "";
                        this.formData[depField.id] = "";
                        const updateFn = (this.formEl as any).__fieldUpdateMap?.[depField.id];
                        if (updateFn) updateFn();
                        void AJAXHandler.fetchSuggestions(depField.dataEndpoint, "", depField.id, this.formEl, currentValue);
                    }
                    const nextValue = this.formData[depField.id];
                    // queuing next level of dependencies for recursive resolution
                    if (nextValue !== undefined && nextValue !== null) {
                        queue.push({ fieldId: depField.id, value: nextValue });
                    }
                }
            });
        }
    }
    /**
     * Creates a default container wrapper for a field if one is not provided by the layout.
     *
     * @param fieldId - The ID of the field for which to create a wrapper.
     * @returns A div element with appropriate ID and styling class.
     */
    private createDefaultWrapper(fieldId: string): HTMLDivElement {
        const wrapper = document.createElement("div");
        wrapper.id = `container-${fieldId}`;
        wrapper.classList.add("field-wrapper");
        return wrapper;
    }
    /**
     * Restores or initializes the field's value based on its type and previously saved data.
     * Also assigns relevant internal update functions for image and radio types.
     *
     * @param field - The field definition from the parsed schema.
     * @param fieldWrapper - The wrapper container for this field.
     * @param fieldEl - The input/select/textarea element associated with the field.
     */
    private initializeFieldElement(
        field: FieldDefinition,
        fieldWrapper: HTMLElement,
        fieldEl: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    ): void {
        // retrieving saved value if it exists
        const savedValue = this.savedData[field.id];

        if (field.type === "checkbox") {
            const checkbox = fieldEl as HTMLInputElement;
            const isChecked = typeof savedValue === "boolean" ? savedValue : false;
            checkbox.checked = isChecked;
            field.value = isChecked;
            this.formData[field.id] = isChecked;

        } else if (field.type !== "image" && field.type !== "radio" && field.type !== "autocomplete" && savedValue !== undefined) {
            fieldEl.value = savedValue;
            field.value = savedValue;
            this.formData[field.id] = savedValue;

        } else if (field.type === "select" && fieldEl instanceof HTMLSelectElement) {
            if (!savedValue && !fieldEl.value && fieldEl.options.length > 0) {
                fieldEl.value = fieldEl.options[0].value;
                field.value = fieldEl.value;
                this.formData[field.id] = fieldEl.value;
                fieldEl.dispatchEvent(new Event("input", { bubbles: true }));
            }

        } else if (field.type === "autocomplete" && typeof savedValue === "string") {
            fieldEl.value = savedValue;
            field.value = savedValue;
            this.formData[field.id] = savedValue;
            const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
            if (updateFn) updateFn();

        }
        if (field.type === "image") {
            const updateValue = () => {
                const getter = (fieldEl as any).getImages;
                if (typeof getter === "function") {
                    const images = getter();
                    field.value = images;
                    this.formData[field.id] = images;
                }
            };
            (this.formEl as any).__fieldUpdateMap[field.id] = updateValue;
            (fieldEl as any)._onChange = updateValue;
            updateValue();
        }

        if (field.type === "radio") {
            const radios = fieldWrapper.querySelectorAll(`input[type="radio"][name="${field.id}"]`) as NodeListOf<HTMLInputElement>;
            if (savedValue) {
                radios.forEach(r => { if (r.value === savedValue) r.checked = true; });
            }
            const checked = Array.from(radios).find(r => r.checked);
            const value = checked?.value ?? "";
            if (!this.formData[field.id] || !Array.from(radios).some(r => r.value === this.formData[field.id])) {
                field.value = value;
                this.formData[field.id] = value;
            }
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
        // triggering input to recalculate length-based validation on init
        if ((field.type === "text" || field.type === "textarea") &&
            field.validations?.some(v => v.rule === "maxLength")) {
            fieldEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
    }
    /**
     * Creates an update function that extracts the field's current value,
     * saves it, performs validation, and applies UI feedback.
     *
     * @param field - The field definition from the parsed schema.
     * @param fieldEl - The actual input/select/textarea element.
     * @param errorContainer - The DOM container for displaying validation errors.
     * @returns A function that updates the value and triggers validation when called.
     */
    private createUpdateValueFunction(
        field: FieldDefinition,
        fieldEl: HTMLElement,
        errorContainer: HTMLElement
    ): () => void {
        return (e?: Event) => {
            let value: any;
            if (field.type === "checkbox") {value = (fieldEl as HTMLInputElement).checked;
            } else if (field.type === "image") {
                const getBase64s = (fieldEl as any).getImages;
                if (typeof getBase64s === "function") {
                    const base64s = getBase64s();
                    field.value = base64s;
                    this.formData[field.id] = base64s;
                }
            } else if (field.type === "radio" && e?.target instanceof HTMLInputElement) {
                value = e.target.value;
            } else if (field.type === "phone") {
                //phone formatting
                const input = fieldEl as HTMLInputElement;
                const oldVal = input.value;
                const oldPos = input.selectionStart || 0;
                const digitsBeforeCursor = oldVal.slice(0, oldPos).replace(/\D/g, "").length;
                const digits = oldVal.replace(/\D/g, "");
                let formatted: string;
                if (digits.length > 6) formatted = `+${digits.slice(0,3)} ${digits.slice(3,6)} ${digits.slice(6)}`;
                else if (digits.length > 3) formatted = `+${digits.slice(0,3)} ${digits.slice(3)}`;
                else formatted = `+${digits}`;
                let cur = 0, seenDigits = 0;
                while (cur < formatted.length && seenDigits < digitsBeforeCursor) {
                    if (/\d/.test(formatted[cur])) seenDigits++;
                    cur++;
                }
                input.value = formatted;
                input.setSelectionRange(cur, cur);
                value = formatted;

            } else {
                value = (fieldEl as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
            }
            // saving field value and updating form state
            field.value = value;
            this.formData[field.id] = value;
            field.value = value;
            this.formData[field.id] = value;
            // triggering dependent field refresh
            this.updateDependentFields(field.id, value);
            this.debouncedSave({ ...this.formData });
            if (this.options?.onFieldChange) {
                this.options.onFieldChange({ ...this.formData }, field.id);
            }
            // running validation and applying feedback styles
            const result = validateField(field, this.errorHandler, this.formId);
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
                // running async validation if defined
                if (field.asyncValidationEndpoint) {
                    void validateAsyncField(field, this.errorHandler, this.formId);
                }
                // seeing if visibility needs to be updated
                if (field.triggers?.length) {
                    setTimeout(() => evaluateConditions(this.parsedSchema, this.formData), 0);
                }
            }
        };
    }

    private generateUUID(): string {
        return crypto.randomUUID();
    }
    /**
     * Submits the form: sanitizes inputs, validates fields,
     * dispatches a `formSubmitted` event if valid, clears state if enabled,
     * resets the form if `clearOnSubmit` is set, and shows a success banner
     * (`formOptions.messageOnSubmit`) for 5 seconds.
     */
    private async triggerSubmit(): Promise<void> {
        // sanitizing all string values in formData before validation
        Object.keys(this.formData).forEach(key => {
            const val = this.formData[key];
            if (typeof val === "string") {this.formData[key] = sanitizeInput(val);}
        });
        const isValid = await this.validateBeforeSubmit();
        if (isValid) {
            const submitEvent = new Event("formSubmitted", { bubbles: true });
            this.formEl.dispatchEvent(submitEvent);
            // dispatching custom event on successful submission
            if (this.parsedSchema.formOptions?.messageOnSubmit) {
                let banner = this.formEl.querySelector(".form-banner");
                if (!banner) {
                    banner = document.createElement("div");
                    banner.classList.add("form-banner");
                }
                if (this.parsedSchema.formOptions?.clearOnSubmit) {
                    const stateManager = this.options?.stateManager ?? new StateManager(new DefaultLocalRepository());
                    this.resetForm();
                    stateManager.clearState(this.formId);
                }
                if (!banner.isConnected) {
                    const progressBar = this.formEl.querySelector(".progress-bar-container");
                    if (progressBar) {
                        progressBar.insertAdjacentElement("afterend", banner);
                    } else {
                        this.formEl.insertBefore(banner, this.formEl.firstChild);
                    }
                }
                banner.classList.remove("failure");
                banner.classList.add("visible", "success");
                banner.textContent = this.parsedSchema.formOptions.messageOnSubmit;

                setTimeout(() => {
                    banner.classList.remove("visible", "success");
                }, 7000);
            } else if (this.parsedSchema.formOptions?.clearOnSubmit) {
                // resetting form and clearing saved state if configured
                const stateManager = this.options?.stateManager ?? new StateManager(new DefaultLocalRepository());
                this.resetForm();
                stateManager.clearState(this.formId);
            }
        } else {
            Logger.logWarning("Submission blocked due to failed validation.", "triggerSubmit", this.formId);
        }
    }
    /**
     * Validates all visible form fields and returns whether the form is valid.
     * Supports both synchronous and asynchronous rules.
     *
     * @returns Promise resolving to true if all fields are valid, false otherwise.
     */
    private async validateBeforeSubmit(): Promise<boolean> {
        let firstInvalidFieldId: string | null = null;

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
                firstInvalidFieldId = id;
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
    /**
     * Adds global keyboard navigation using Enter, ArrowUp, and ArrowDown.
     * Supports field-to-field navigation and optional final submission.
     */
    private addGlobalFieldNavigation(): void {
        // collecting all enabled input fields for navigation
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
            const active=document.activeElement as HTMLElement;
            const isTextInput=active?.tagName==="INPUT"||active?.tagName==="TEXTAREA"||active?.tagName==="SELECT";
            if(!isTextInput) return;
            // skipping keyboard navigation if autocomplete dropdown is open
            if(active.classList.contains("autocomplete-input") && ["ArrowUp", "ArrowDown", "Enter"].includes(e.key)) {
                return;
            }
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
    /**
     * Resets all form values to their default DOM values.
     * Also resets layout step if step-based layout is enabled.
     */
    public resetForm(): void {
        // temporarily disabling logging to avoid noise during reset
        const prevLogging = Logger['config'].loggingEnabled;
        Logger['config'].loggingEnabled = false;
        Object.keys(this.formData).forEach((key) => delete this.formData[key]);
        this.formEl.reset();
        this.errorHandler.clearFormError();
        // syncing internal state with DOM values after reset
        this.parsedSchema.fields.forEach((field) => {
            const fieldEl = this.formEl.querySelector(`#${field.id}`) as HTMLInputElement | HTMLSelectElement;

            if (!fieldEl) return;

            if (field.type === "checkbox" && fieldEl instanceof HTMLInputElement) {
                this.formData[field.id] = fieldEl.checked;
            } else if (field.type === "radio") {
                const checked = this.formEl.querySelector(`input[type="radio"][name="${field.id}"]:checked`) as HTMLInputElement;
                this.formData[field.id] = checked?.value || "";
            } else {this.formData[field.id] = fieldEl.value;}
            const updateFn = (this.formEl as any).__fieldUpdateMap?.[field.id];
            if (updateFn) updateFn();
        });
        this.parsedSchema.fields.forEach((field) => {
            this.errorHandler.clearFieldError(field.id);
        });
        // restoring previous logging config
        Logger['config'].loggingEnabled = prevLogging;
        if (this.parsedSchema.formOptions?.useSteps) {this.layoutRenderer?.resetToFirstStep();}
        // re-evaluating visibility conditions
        evaluateConditions(this.parsedSchema, this.formData);
    }
}