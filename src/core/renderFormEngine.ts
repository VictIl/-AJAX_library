import {FieldDefinition, FormOptions} from "../types";
import {Logger} from "../formProcessing/logger";
/**
 * @returns A newly created HTMLFormElement with `noValidate` set to true.
 */
export function createFormElement(): HTMLFormElement {
    const formEl = document.createElement("form");
    formEl.noValidate = true;
    return formEl;
}
/**
 * Creates and returns a styled submit button for the form.
 *
 * @param options - Optional form-level options to determine button label customization.
 * @param formId - Optional form ID to uniquely identify the button (useful in multi-form setups).
 * @returns A configured HTMLButtonElement.
 */
export function createSubmitButton(options?: FormOptions, formId?: string): HTMLButtonElement {
    const submit = document.createElement("button");
    submit.type = "submit";
    //submit.id = "submit-btn";
    submit.id = formId ? `submit-btn-${formId}` : "submit-btn";
    submit.innerText = options?.buttonLabels?.submit || "Submit";
    submit.className = "submit-button";
    return submit;
}
/**
 * Dynamically generates an HTML field element based on the provided field definition.
 *
 * @param fieldDef - The field configuration object.
 * @returns An HTML element containing the field, its label, error container, additional UI helpers.
 */
export function createFieldElement(fieldDef: FieldDefinition): HTMLElement {
    let fieldEl: HTMLElement;
    const fieldContainer = document.createElement("div");
    fieldContainer.id = `container-${fieldDef.id}`;

    //new
    const errorContainer = document.createElement("div");
    errorContainer.id = `error-${fieldDef.id}`;
    errorContainer.classList.add("error-message");
    errorContainer.style.color = "red";
    errorContainer.style.display = "none";

    switch (fieldDef.type) {
        case "email":
        case "date":
        case "text":
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", fieldDef.type);
            fieldEl.id = fieldDef.id;
            break;
        case "checkbox":
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", fieldDef.type);
            fieldEl.id = fieldDef.id;
            fieldEl.classList.add("checkbox-input");
            break;
        case "phone":
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", "tel");
            fieldEl.id = fieldDef.id;
            fieldEl.classList.add("phone-input");
            break;

        case "autocomplete":
            fieldEl = document.createElement("input");
            fieldEl.id = fieldDef.id;
            fieldEl.setAttribute("type", "text");
            fieldEl.classList.add("autocomplete-input");
            break;
        case "password":
            const passwordWrapper = document.createElement("div");
            passwordWrapper.className = "password-wrapper";

            const passwordInput = document.createElement("input");
            passwordInput.type = "password";
            passwordInput.id = fieldDef.id;

            const toggle = document.createElement("span");
            toggle.className = "eye-toggle";
            toggle.innerHTML = `
            <svg class="eye-icon eye-visible" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/>
                <circle cx="12" cy="12" r="3"/>
            </svg> 
            <svg class="eye-icon eye-hidden"  xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="4"  stroke-linecap="round" stroke-linejoin="round"> 
              <circle cx="12" cy="12" r="3"/> 
               <path d="
                M1,12 
                C1,12 6,4 12,4 
                S23,12 23,12 
                S18,20 12,20 
                S1,12 1,12 
                Z" />
              <line x1="2" y1="2" x2="22" y2="22"/>
            </svg>

        `;

            toggle.addEventListener("click", () => {
                const isHidden = passwordInput.getAttribute("type") === "password";
                passwordInput.type = passwordInput.type === "password" ? "text" : "password";
                toggle.classList.toggle("showing", isHidden);
            });

            passwordWrapper.appendChild(passwordInput);
            passwordWrapper.appendChild(toggle);

            fieldEl = passwordWrapper;
            break;

        case "radio":
            fieldEl = document.createElement("div");
            fieldEl.id = fieldDef.id;
            fieldEl.classList.add("radio-wrapper");

            if (fieldDef.options && fieldDef.options.length > 0) {
                fieldDef.options.forEach(option => {
                    const sanitizedOption = String(option).trim();

                    const radioWrapper = document.createElement("label");
                    radioWrapper.classList.add("radio-option");

                    const radio = document.createElement("input");
                    radio.type = "radio";
                    radio.name = fieldDef.id;
                    radio.value = sanitizedOption;
                    radio.id = `${fieldDef.id}-${sanitizedOption}`;

                    radioWrapper.appendChild(radio);
                    radioWrapper.appendChild(document.createTextNode(sanitizedOption));

                    fieldEl.appendChild(radioWrapper);
                });
            }else if(fieldDef.dataEndpoint){
                const placeholder = document.createElement("input");
                placeholder.type = "radio";
                placeholder.name = fieldDef.id;
                placeholder.style.display = "none"; // invisible dummy
                fieldEl.appendChild(placeholder);

                //Logger.logInfo("Radio field '${fieldDef.id}' has no static options. Waiting for AJAX., "renderFormEngine");
            } else {
                Logger.logWarning("Radio field has no options.");
            }
            break;
        case "textarea":
            const ta = document.createElement("textarea");
            ta.id = fieldDef.id;
            ta.classList.add("textarea-input");
            // give it some visible height:
            ta.rows = 4;
            fieldEl = ta;
            break;

        case "select":
            fieldEl = document.createElement("select");
            fieldEl.id = fieldDef.id;

            if (fieldDef.options) {
                fieldDef.options.forEach(option => {
                    const optionEl = document.createElement("option");
                    optionEl.value = option;
                    optionEl.innerText = option;
                    fieldEl.appendChild(optionEl);
                });
            } else {
                Logger.logWarning(`Dropdown '${fieldDef.id}' has no options defined`, "renderFormEngine");
            }
            break;

        case "image": {
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", "file");
            fieldEl.id = fieldDef.id;
            fieldEl.setAttribute("accept", fieldDef.accept || "image/*");

            if (fieldDef.options?.includes("multiple")) {
                fieldEl.setAttribute("multiple", "true");
            }

            const previewContainer = document.createElement("div");
            previewContainer.id = `preview-${fieldDef.id}`;
            previewContainer.classList.add("image-preview-container");

            const base64Images: string[] = [];

            const renderPreviews = () => {
                previewContainer.innerHTML = "";
                base64Images.forEach((base64, index) => {
                    const wrapper = document.createElement("div");
                    wrapper.style.position = "relative";
                    wrapper.style.display = "inline-block";
                    wrapper.classList.add("image-preview-container");

                    const img = document.createElement("img");
                    img.className = "image-preview";
                    img.src = base64;

                    const removeBtn = document.createElement("button");
                    removeBtn.innerText="X";
                    removeBtn.classList.add("image-remove-btn");
                    removeBtn.onclick=(e) => {
                        e.preventDefault();
                        base64Images.splice(index, 1);
                        renderPreviews();
                        const input = fieldEl as HTMLInputElement;
                        const dt = new DataTransfer();
                        const currentFiles = Array.from(input.files || []);
                        currentFiles.forEach((file, i) => {
                            if(i!==index) {dt.items.add(file);}
                        });
                        input.files=dt.files;
                        fieldDef.value = [...base64Images];
                        (fieldEl as any)._onChange?.();
                    };

                    wrapper.append(img, removeBtn);
                    previewContainer.appendChild(wrapper);
                });
            };

            fieldEl.addEventListener("change", (e) => {
                base64Images.length = 0;
                previewContainer.innerHTML = "";

                const files = Array.from((e.target as HTMLInputElement).files || []);
                const dt = new DataTransfer();

                files.forEach((file, index) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                        const base64 = reader.result as string;
                        base64Images.push(base64);
                        fieldDef.value = [...base64Images];
                        renderPreviews();
                        (fieldEl as any)._onChange?.();
                    };
                    reader.readAsDataURL(file);
                });
            });

            (fieldEl as any).getImages = () => base64Images;

            fieldContainer.appendChild(fieldEl);
            fieldContainer.appendChild(previewContainer);
            break;
        }


        default:
            Logger.logWarning(`Unrecognized field type '${fieldDef.type}' for field '${fieldDef.id}'`, "renderFormEngine");
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", "text");
            fieldEl.id = fieldDef.id;
    }
    if (fieldDef.label) {

        const labelEl = document.createElement("label");
        labelEl.classList.add("field-label");
        labelEl.innerText = fieldDef.label;

        const needsFor = !["radio", "image"].includes(fieldDef.type);
        if (needsFor) {
            labelEl.setAttribute("for", fieldDef.id);
        }
        if (fieldDef.type === "checkbox") {
            fieldContainer.appendChild(fieldEl);
            fieldContainer.appendChild(labelEl);
        } else {
            fieldContainer.appendChild(labelEl);
        }
    }
    if (fieldDef.placeholder && ("placeholder" in fieldEl)) {
        (fieldEl as HTMLInputElement | HTMLTextAreaElement).placeholder = fieldDef.placeholder;
    }

    if (fieldDef.note && fieldDef.notePosition === "above") {
        const noteDiv = document.createElement("div");
        noteDiv.classList.add("field-note");
        noteDiv.innerText = fieldDef.note;
        fieldContainer.appendChild(noteDiv);
    }
    if (fieldDef.note/* && fieldDef.notePosition === "help-icon"*/) {

        const helpIcon = document.createElement("span");
        helpIcon.classList.add("help-icon");
        helpIcon.innerText = "?";

        const tooltip = document.createElement("div");
        tooltip.classList.add("help-tooltip");
        tooltip.innerText = fieldDef.note;

        helpIcon.appendChild(tooltip);

        const labelEl = fieldContainer.querySelector("label");
        if (labelEl) {
            labelEl.appendChild(helpIcon);
        } else {
            fieldContainer.insertBefore(helpIcon, fieldContainer.firstChild);
        }
    }

    if (fieldDef.type != "checkbox") fieldContainer.appendChild(fieldEl);

    const maxLengthRule = fieldDef.validations?.find(v => v.rule === "maxLength" && v.value?.length);
    if (maxLengthRule && (fieldDef.type === "text" || fieldDef.type === "textarea")) {
        const limit = maxLengthRule.value.length;

        const counter = document.createElement("div");
        counter.className = "char-counter";
        counter.innerText = `0 / ${limit}`;

        (fieldEl as HTMLInputElement | HTMLTextAreaElement).addEventListener("input", (e) => {
            const len = (e.target as HTMLInputElement | HTMLTextAreaElement).value.length;
            counter.innerText = `${len} / ${limit}`;
        });

        fieldContainer.appendChild(counter);
    }

    fieldContainer.appendChild(errorContainer);
    return fieldContainer;
}